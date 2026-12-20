import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Page from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { SelectField } from '../../components/ui/Fields';
import Icon from '../../components/ui/Icon';
import { useAuth } from '../../context/AuthContext';
import useBase from '../../hooks/useBase';
import useFetch from '../../hooks/useFetch';
import { parseError } from '../../services/api';
import { academicsApi, aiApi } from '../../services/endpoints';
import { yearLabel } from '../../utils/format';

const MODES = [
  ['ask', 'Ask a question', 'help'], ['explain', 'Explain simply', 'lightbulb'], ['steps', 'Step by step', 'format_list_numbered'],
  ['summarize', 'Summarize', 'summarize'], ['mcq', 'Generate MCQs', 'checklist'], ['practice', 'Practice questions', 'edit_note'],
];
const NEEDS_TEXT = new Set(['ask', 'explain', 'steps']);

export default function AssistantPage() {
  const { user } = useAuth();
  const base = useBase();
  const [sp] = useSearchParams();
  const student = user.role === 'student';
  const s = user.student;
  const [f, setF] = useState({ branch: s ? String(s.branch) : '', year: s ? String(s.year_number) : '', semester: s ? String(s.semester_number) : '', subject: sp.get('subject') || '', unit: '' });
  const [mode, setMode] = useState('ask');
  const [text, setText] = useState('');
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  const status = useFetch(() => aiApi.status(), []);
  const branches = useFetch(() => academicsApi.branches(), [], { enabled: student });
  const subjects = useFetch(() => academicsApi.subjects(student ? { branch: f.branch, year: f.year, semester: f.semester } : {}), [f.branch, f.year, f.semester], { enabled: !student || !!f.branch });
  const units = useFetch(() => academicsApi.units({ subject: f.subject }), [f.subject], { enabled: !!f.subject });

  // deep link ?subject=ID -> align branch/year/semester with that subject
  useEffect(() => {
    const id = sp.get('subject');
    if (id && student) academicsApi.subject(id).then((sub) => setF((x) => ({ ...x, branch: String(sub.branch), year: String(sub.year_number), semester: String(sub.semester_number), subject: String(sub.id) }))).catch(() => {});
  }, [sp, student]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [log, busy]);

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value, ...(k === 'subject' ? { unit: '' } : {}), ...(['branch', 'year', 'semester'].includes(k) ? { subject: '', unit: '' } : {}) }));
  const canSend = f.subject && !busy && (!NEEDS_TEXT.has(mode) || text.trim());

  const send = async (e) => {
    e.preventDefault();
    if (!canSend) return;
    const label = MODES.find((m) => m[0] === mode)[1];
    const question = text.trim();
    setLog((l) => [...l, { role: 'user', text: question || label, mode: label }]);
    setText(''); setBusy(true);
    try {
      const body = { message: question, mode, ...(f.unit ? { unit: Number(f.unit) } : { subject: Number(f.subject) }) };
      const r = await aiApi.ask(body);
      setLog((l) => [...l, { role: 'ai', text: r.answer, sources: r.sources, llm: r.llm_used }]);
    } catch (err) {
      setLog((l) => [...l, { role: 'error', text: parseError(err, 'The assistant could not answer.').message }]);
    } finally { setBusy(false); }
  };

  return (
    <Page crumbs={[{ label: 'AI Study Assistant' }]} title="AI Study Assistant" subtitle="Answers come from your college's uploaded notes. If the notes don't cover it, the assistant says so." wide>
      {status.data && !status.data.llm_enabled && (
        <div className="flex items-start gap-gutter-sm px-gutter-md py-3 rounded-md bg-warning-tint text-warning font-body text-body-md">
          <Icon name="info" className="text-[20px] mt-0.5" />
          <span>The AI provider is not configured on this server yet, so the assistant shows the most relevant passages from your notes instead of a written answer.</span>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-gutter-lg items-start">
        <section className="bg-light-surface-container-low/50 border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-md lg:sticky lg:top-4">
          <h2 className="font-title text-title-md text-light-on-surface">Study material</h2>
          {student && <>
            <SelectField label="Branch" value={f.branch} onChange={set('branch')} options={(branches.data || []).map((b) => ({ value: b.id, label: b.code }))} />
            <div className="grid grid-cols-2 gap-gutter-sm">
              <SelectField label="Year" value={f.year} onChange={set('year')} options={[1, 2, 3, 4].map((n) => ({ value: n, label: yearLabel(n) }))} />
              <SelectField label="Semester" value={f.semester} onChange={set('semester')} options={[1, 2].map((n) => ({ value: n, label: `Sem ${n}` }))} />
            </div>
          </>}
          <SelectField label="Subject" value={f.subject} onChange={set('subject')} placeholder="Choose a subject" options={(subjects.data || []).map((x) => ({ value: x.id, label: `${x.code} · ${x.name}` }))} />
          <SelectField label="Unit (optional)" value={f.unit} onChange={set('unit')} placeholder="All units" disabled={!f.subject} options={(units.data || []).map((u) => ({ value: u.id, label: `Unit ${u.number} — ${u.title}` }))} />
          <div>
            <span className="font-label text-label-md text-light-on-surface">What do you need?</span>
            <div className="flex flex-wrap gap-gutter-sm mt-2" role="radiogroup" aria-label="Assistant mode">
              {MODES.map(([key, name, icon]) => (
                <button key={key} type="button" role="radio" aria-checked={mode === key} onClick={() => setMode(key)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border font-label text-label-md transition-colors duration-state-change ${mode === key ? 'bg-light-primary text-light-on-primary border-transparent' : 'border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'}`}>
                  <Icon name={icon} className="text-[16px]" />{name}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md min-h-[420px]">
          <div className="flex-1 flex flex-col gap-gutter-md" aria-live="polite">
            {log.length === 0 && (
              <div className="flex flex-col items-center text-center gap-gutter-sm py-section border border-dashed border-light-outline-variant rounded-lg text-light-on-surface-variant">
                <Icon name="smart_toy" className="text-[36px] text-light-secondary" />
                <p className="font-title text-title-md text-light-on-surface">Pick a subject, then ask away</p>
                <p className="font-body text-body-md max-w-md">Try “Explain Unit 2 in simple words”, “Summarize this unit” or “Generate MCQs”.</p>
              </div>
            )}
            {log.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[92%] rounded-lg px-gutter-md py-3 font-body text-body-md ${m.role === 'user' ? 'bg-light-primary text-light-on-primary' : m.role === 'error' ? 'bg-light-error-container text-light-on-error-container' : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface'}`}>
                  {m.mode && <span className="block font-label text-label-sm opacity-80 mb-1">{m.mode}</span>}
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.sources?.length > 0 && (
                    <details className="mt-3 border-t border-light-outline-variant pt-2">
                      <summary className="cursor-pointer font-label text-label-md text-light-primary">Sources ({m.sources.length})</summary>
                      <ul className="mt-2 flex flex-col gap-1.5">
                        {m.sources.map((x) => (
                          <li key={x.n} className="font-body text-body-sm text-light-on-surface-variant">
                            <Badge tone="neutral" className="mr-1">[{x.n}]</Badge>
                            <Link className="text-light-primary hover:underline" to={`${base}/notes/${x.note}`}>{x.title}</Link> · Unit {x.unit} · p.{x.page}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              </div>
            ))}
            {busy && <div className="flex items-center gap-gutter-sm text-light-on-surface-variant font-body text-body-md"><Icon name="progress_activity" className="animate-spin text-[20px]" />Reading your notes…</div>}
            <div ref={endRef} />
          </div>
          <form onSubmit={send} className="flex gap-gutter-sm items-end sticky bottom-0 bg-light-surface pt-2">
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={2000} aria-label="Your question"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e); } }}
              placeholder={NEEDS_TEXT.has(mode) ? 'Type your question…' : 'Optional: add a topic to focus on'}
              className="flex-1 rounded-md border border-light-outline-variant bg-light-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary" />
            <Button type="submit" icon="send" disabled={!canSend} loading={busy}>Send</Button>
          </form>
        </section>
      </div>
    </Page>
  );
}
