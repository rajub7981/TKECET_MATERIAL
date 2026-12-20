"""Retrieval-augmented generation over uploaded note PDFs (no external vector DB needed)."""
import io
import json
import logging
import math
import re
import urllib.error
import urllib.request
from collections import Counter

from django.conf import settings

from .models import NoteChunk

logger = logging.getLogger("apps")
CHUNK_CHARS, OVERLAP, MAX_PAGES = 1000, 150, 400
STOP = set("a an the of to in on for and or is are was were be by with as at from that this it its what how why which who "
           "explain define describe give me about into than then them they their can could should would do does did".split())


def _tokens(text):
    return [t for t in re.findall(r"[a-z0-9_+#]+", text.lower()) if t not in STOP and len(t) > 1]


def index_note(note):
    """(Re)build text chunks for a note. Scanned/image-only PDFs yield no chunks."""
    from pypdf import PdfReader

    NoteChunk.objects.filter(note=note).delete()
    note.file.open("rb")
    try:
        reader = PdfReader(io.BytesIO(note.file.read()))
    finally:
        note.file.close()
    chunks, idx = [], 0
    for page_no, page in enumerate(reader.pages[:MAX_PAGES], start=1):
        text = re.sub(r"\s+", " ", page.extract_text() or "").strip()
        start = 0
        while start < len(text):
            piece = text[start:start + CHUNK_CHARS]
            if len(piece) > 40:
                chunks.append(NoteChunk(note=note, index=idx, page=page_no, text=piece))
                idx += 1
            start += CHUNK_CHARS - OVERLAP
    NoteChunk.objects.bulk_create(chunks, batch_size=200)
    return len(chunks)


def retrieve(chunks, query, k=6):
    """BM25 ranking over an in-memory list of chunks."""
    q_terms = set(_tokens(query))
    docs = [(c, _tokens(c.text)) for c in chunks]
    if not q_terms or not docs:
        return []
    n = len(docs)
    avg = sum(len(t) for _, t in docs) / n or 1
    df = Counter(term for _, toks in docs for term in set(toks) if term in q_terms)
    scored = []
    for chunk, toks in docs:
        tf = Counter(toks)
        score = 0.0
        for term in q_terms:
            if tf[term]:
                idf = math.log(1 + (n - df[term] + 0.5) / (df[term] + 0.5))
                score += idf * tf[term] * 2.2 / (tf[term] + 1.2 * (0.25 + 0.75 * len(toks) / avg))
        if score > 0:
            scored.append((score, chunk))
    scored.sort(key=lambda x: -x[0])
    return [c for _, c in scored[:k]]


def ai_enabled():
    return bool(settings.AI_PROVIDER and settings.AI_API_KEY and settings.AI_MODEL)


def _post(url, headers, payload):
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:  # noqa: S310 - provider URL from server config
            return json.loads(resp.read().decode())
    except urllib.error.HTTPError as exc:
        logger.warning("AI provider error %s: %s", exc.code, exc.read()[:300])
        raise RuntimeError(f"The AI provider returned an error ({exc.code}).") from exc
    except (urllib.error.URLError, TimeoutError) as exc:
        raise RuntimeError("Could not reach the AI provider.") from exc


def call_llm(system, user_prompt):
    provider = settings.AI_PROVIDER
    if provider == "anthropic":
        base = settings.AI_BASE_URL or "https://api.anthropic.com"
        data = _post(f"{base.rstrip('/')}/v1/messages",
                     {"x-api-key": settings.AI_API_KEY, "anthropic-version": "2023-06-01",
                      "content-type": "application/json"},
                     {"model": settings.AI_MODEL, "max_tokens": 1500, "system": system,
                      "messages": [{"role": "user", "content": user_prompt}]})
        return "".join(b.get("text", "") for b in data.get("content", []))
    base = settings.AI_BASE_URL or "https://api.openai.com/v1"
    data = _post(f"{base.rstrip('/')}/chat/completions",
                 {"Authorization": f"Bearer {settings.AI_API_KEY}", "content-type": "application/json"},
                 {"model": settings.AI_MODEL, "max_tokens": 1500,
                  "messages": [{"role": "system", "content": system}, {"role": "user", "content": user_prompt}]})
    return data["choices"][0]["message"]["content"]


SYSTEM = (
    "You are CampusNotes Study Assistant for engineering students. Answer ONLY from the numbered excerpts of the "
    "college's uploaded study notes provided by the user. If the excerpts do not contain enough information, say "
    "exactly: 'The uploaded material does not contain enough information to answer this.' Do not invent facts. "
    "Cite excerpts like [1], [2]. Use clear, simple language."
)
MODE_INSTRUCTIONS = {
    "ask": "Answer the student's question.",
    "explain": "Explain the topic in simple language, step by step, with a small example if the notes provide one.",
    "summarize": "Summarize the material as concise bullet points grouped by topic.",
    "mcq": "Create 5 multiple-choice questions (4 options each) with the correct answer and a one-line explanation.",
    "practice": "Create 5 practice questions (short and long answer) based on the material, then give model answers.",
    "steps": "Explain the concept step by step, numbering each step.",
}
NOT_ENOUGH = "The uploaded material does not contain enough information to answer this."
