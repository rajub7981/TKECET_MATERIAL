import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { parseError } from '../services/api';
import { notesApi, studentApi } from '../services/endpoints';
import { fmtDate } from '../utils/format';
import Button from './ui/Button';
import Icon from './ui/Icon';

/** PDF card: unit no./title, PDF title, filename, size, upload date, View / Download / Bookmark. */
export default function PdfCard({ note, base, canBookmark = false, onBookmarkChange, showSubject = false }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [marked, setMarked] = useState(note.is_bookmarked);

  const download = async () => {
    setBusy(true);
    try { await notesApi.download(note); toast.success('Download started'); }
    catch (e) { toast.error(parseError(e, 'Download failed.').message); }
    finally { setBusy(false); }
  };
  const toggle = async () => {
    try {
      if (marked) await studentApi.removeBookmark(note.id); else await studentApi.addBookmark(note.id);
      setMarked(!marked);
      toast.success(marked ? 'Bookmark removed' : 'Bookmarked');
      onBookmarkChange?.(note, !marked);
    } catch (e) { toast.error(parseError(e).message); }
  };

  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col md:flex-row md:items-center gap-gutter-md">
      <span className="hidden md:inline-flex items-center justify-center w-11 h-11 rounded bg-light-error-container/50 text-light-error shrink-0"><Icon name="picture_as_pdf" className="text-[24px]" /></span>
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <span className="font-mono text-mono-md text-light-primary">
          {showSubject ? `${note.subject_code} · ` : ''}UNIT {note.unit_number}<span className="text-light-on-surface-variant font-body text-body-sm"> — {note.unit_title}</span>
        </span>
        <Link to={`${base}/notes/${note.id}`} className="font-title text-title-md text-light-on-surface hover:text-light-primary truncate">{note.title}</Link>
        {note.description && <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-2">{note.description}</p>}
        <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-1 font-body text-body-sm text-light-on-surface-variant tabular-nums">
          <span className="inline-flex items-center gap-1 truncate max-w-[16rem]"><Icon name="draft" className="text-[14px]" />{note.original_filename}</span>
          <span>{note.file_size_display}</span>
          {note.page_count > 0 && <span>{note.page_count} pages</span>}
          <span>Uploaded {fmtDate(note.created_at)}</span>
        </div>
      </div>
      <div className="flex items-center gap-gutter-sm shrink-0">
        <Button as={Link} to={`${base}/notes/${note.id}`} size="sm" icon="visibility">View PDF</Button>
        <Button variant="secondary" size="sm" icon="download" loading={busy} onClick={download}>Download</Button>
        {canBookmark && (
          <button type="button" onClick={toggle} aria-pressed={marked} aria-label={marked ? 'Remove bookmark' : 'Bookmark'} title={marked ? 'Remove bookmark' : 'Bookmark'}
            className={`inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant hover:bg-light-surface-container ${marked ? 'text-light-primary bg-primary-tint' : 'text-light-on-surface-variant'}`}>
            <Icon name="bookmark" fill={marked} className="text-[20px]" />
          </button>
        )}
      </div>
    </div>
  );
}
