"""PDF validation, hashing and secure streaming helpers."""
import hashlib
import io
import logging
import re

from django.conf import settings
from django.http import FileResponse
from rest_framework import serializers

logger = logging.getLogger("apps")


def humanize_size(num):
    num = float(num or 0)
    for unit in ("B", "KB", "MB", "GB"):
        if num < 1024 or unit == "GB":
            return f"{num:.0f} {unit}" if unit == "B" else f"{num:.1f} {unit}"
        num /= 1024


def validate_pdf_upload(upload):
    """Reject anything that is not a real, reasonably sized PDF."""
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    name = (upload.name or "").lower()
    if not name.endswith(".pdf"):
        raise serializers.ValidationError("Only .pdf files are allowed.")
    if upload.size == 0:
        raise serializers.ValidationError("The uploaded file is empty.")
    if upload.size > max_bytes:
        raise serializers.ValidationError(f"File is too large. Maximum size is {settings.MAX_UPLOAD_MB} MB.")
    upload.seek(0)
    head = upload.read(1024)
    upload.seek(0)
    if b"%PDF-" not in head:
        raise serializers.ValidationError("This file is not a valid PDF document.")
    return upload


def sha256_of(upload):
    digest = hashlib.sha256()
    upload.seek(0)
    for chunk in upload.chunks():
        digest.update(chunk)
    upload.seek(0)
    return digest.hexdigest()


def pdf_page_count(upload):
    try:
        from pypdf import PdfReader

        upload.seek(0)
        count = len(PdfReader(io.BytesIO(upload.read())).pages)
        upload.seek(0)
        return count
    except Exception:  # noqa: BLE001 - metadata only, never block an upload
        upload.seek(0)
        return 0


def safe_filename(name):
    name = re.sub(r"[^\w.\- ]+", "_", name or "document.pdf").strip() or "document.pdf"
    return name if name.lower().endswith(".pdf") else f"{name}.pdf"


def stream_pdf(field_file, filename, download=False):
    """Stream a stored PDF. Only ever called after an explicit permission check."""
    handle = field_file.open("rb")
    response = FileResponse(handle, content_type="application/pdf")
    disposition = "attachment" if download else "inline"
    response["Content-Disposition"] = f'{disposition}; filename="{safe_filename(filename)}"'
    response["X-Content-Type-Options"] = "nosniff"
    response["Cache-Control"] = "private, no-store"
    return response
