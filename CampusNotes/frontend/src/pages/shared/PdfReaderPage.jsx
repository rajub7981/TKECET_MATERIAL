import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import Page from '../../components/Page';
import PdfViewer from '../../components/PdfViewer';
import Icon from '../../components/ui/Icon';
import { Skeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import useBase from '../../hooks/useBase';
import { parseError } from '../../services/api';
import { notesApi, paperApi, studentApi } from '../../services/endpoints';
import { yearLabel } from '../../utils/format';

function printBlob(blob) {
  const url = URL.createObjectURL(blob);
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  frame.src = url;
  frame.onload = () => { try { frame.contentWindow.focus(); frame.contentWindow.print(); } catch { window.open(url, '_blank'); } };
  document.body.appendChild(frame);
  setTimeout(() => { frame.remove(); URL.revokeObjectURL(url); }, 120000);
}

export default function PdfReaderPage({ kind = 'note' }) {
  const { id } = useParams();
  const { user } = useAuth();
  const base = useBase();
  const toast = useToast();
  const [meta, setMeta] = useState(null);
  const [blob, setBlob] = useState(null);
  const [error, setError] = useState('');
  const [marked, setMarked] = useState(false);
  const loadedFor = useRef(null);
  const isPaper = kind === 'paper';

  useEffect(() => {
    if (loadedFor.current === `${kind}-${id}`) return; // avoid double view-count in StrictMode
    loadedFor.current = `${kind}-${id}`;
    setMeta(null); setBlob(null); setError('');
    (async () => {
      try {
        const m = await (isPaper ? paperApi.get(id) : notesApi.get(id));
        setMeta(m); setMarked(!!m.is_bookmarked);
        setBlob(await (isPaper ? paperApi.blob(id) : notesApi.blob(id)));
      } catch (e) { setError(parseError(e, 'Could not open this document.').message); }
    })();
  }, [id, kind, isPaper]);

  const download = async () => {
    try { await (isPaper ? paperApi.download(meta) : notesApi.download(meta)); toast.success('Download started'); }
    catch (e) { toast.error(parseError(e, 'Download failed.').message); }
  };
  const toggleMark = async () => {
    try {
      if (marked) await studentApi.removeBookmark(meta.id); else await studentApi.addBookmark(meta.id);
      setMarked(!marked); toast.success(marked ? 'Bookmark removed' : 'Bookmarked');
    } catch (e) { toast.error(parseError(e).message); }
  };

  let crumbs = [{ label: 'Document' }];
  if (meta && !isPaper) {
    const q = `branch=${meta.branch}&year=${meta.year_number}&semester=${meta.semester_number}`;
    const sub = { label: meta.subject_name, to: `${base}/subjects/${meta.subject}` };
    crumbs = user.role === 'student' ? [
      { label: 'Branches', to: '/student/branches' }, { label: meta.branch_code, mono: true, to: `/student/branches/${meta.branch}` },
      { label: yearLabel(meta.year_number), to: `/student/subjects?${q}` }, { label: `Semester ${meta.semester_number}`, to: `/student/subjects?${q}` },
      sub, { label: `Unit ${meta.unit_number}`, to: `${base}/subjects/${meta.subject}#unit-${meta.unit_number}` }, { label: meta.title },
    ] : user.role === 'lecturer' ? [{ label: 'My Subjects', to: `${base}/subjects` }, sub, { label: `Unit ${meta.unit_number}` }, { label: meta.title }]
      : [{ label: 'Admin', to: '/admin' }, { label: 'Notes', to: '/admin/notes' }, { label: meta.title }];
  } else if (meta && isPaper) {
    crumbs = [{ label: 'Admin', to: '/admin' }, { label: 'Question Papers', to: `${base}/papers` }, { label: meta.title }].filter((c, i) => user.role === 'admin' || i > 0);
  }

  const actions = meta && (
    <>
      {user.role === 'student' && !isPaper && (
        <button type="button" onClick={toggleMark} aria-pressed={marked} aria-label={marked ? 'Remove bookmark' : 'Bookmark'} title="Bookmark"
          className={`inline-flex items-center justify-center w-9 h-9 rounded ${marked ? 'text-light-primary bg-primary-tint' : 'text-light-on-surface-variant hover:bg-light-surface-container'}`}><Icon name="bookmark" fill={marked} className="text-[22px]" /></button>
      )}
      <button type="button" onClick={() => blob && printBlob(blob)} disabled={!blob} aria-label="Print PDF" title="Print" className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-light-surface-container disabled:opacity-40"><Icon name="print" className="text-[22px]" /></button>
      <button type="button" onClick={download} aria-label="Download PDF" title="Download" className="inline-flex items-center justify-center w-9 h-9 rounded text-light-primary hover:bg-primary-tint"><Icon name="download" className="text-[22px]" /></button>
    </>
  );

  return (
    <Page crumbs={crumbs} title={meta?.title || 'Loading…'} wide
      subtitle={meta && `${meta.subject_name} · ${isPaper ? meta.exam_type_display + ' ' + meta.exam_year : `Unit ${meta.unit_number} — ${meta.unit_title}`} · ${meta.file_size_display}`}
      actions={meta && !isPaper && meta.is_published === false ? <span className="px-3 py-1 rounded-full bg-warning-tint text-warning font-label text-label-sm self-center">Draft — not visible to students</span> : undefined}>
      {error ? <ErrorState message={error} /> : !blob ? <Skeleton className="h-[70vh] w-full rounded-md" /> : <PdfViewer blob={blob} toolbarExtra={actions} />}
    </Page>
  );
}
