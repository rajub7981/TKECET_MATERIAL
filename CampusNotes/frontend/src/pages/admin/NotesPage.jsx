import { useState } from 'react';
import { Link } from 'react-router-dom';
import ResourceManager from '../../components/admin/ResourceManager';
import FormModal from '../../components/admin/FormModal';
import { crumbs, fmtDateTime, toFormData } from '../../components/admin/format';
import Page from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { RowSkeletons } from '../../components/ui/Skeleton';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import api, { parseError } from '../../services/api';

const subjectLabel = (s) => `${s.code} · ${s.name} (${s.branch_code} Y${s.year_number} S${s.semester_number})`;
const TONE = { uploaded: 'success', replaced: 'primary', updated: 'neutral', published: 'success', unpublished: 'warning', deleted: 'error' };

function History() {
  const state = useFetch(() => api.get('/notes/history/').then((r) => r.data), []);
  if (state.loading && !state.data) return <RowSkeletons />;
  if (state.error) return <ErrorState message={state.error} onRetry={state.reload} />;
  if (!state.data.length) return <EmptyState icon="history" title="No upload activity yet">Uploads, replacements and deletions will be listed here.</EmptyState>;
  return (
    <DataTable rows={state.data} columns={[
      { key: 'created_at', header: 'When', render: (h) => fmtDateTime(h.created_at) },
      { key: 'action', header: 'Action', render: (h) => <Badge tone={TONE[h.action]}>{h.action_display}</Badge> },
      { key: 'note_title', header: 'PDF', render: (h) => <div className="flex flex-col"><span className="font-label text-label-lg">{h.note_title}</span><span className="text-body-sm text-light-on-surface-variant">{h.context}</span></div> },
      { key: 'filename', header: 'File' },
      { key: 'user_name', header: 'By', render: (h) => h.user_name || '–' },
    ]} />
  );
}

export default function NotesPage() {
  const toast = useToast();
  const [tab, setTab] = useState('files');
  const [replacing, setReplacing] = useState(null);
  const [version, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);

  const togglePublish = async (n) => {
    try { await api.patch(`/notes/${n.id}/`, { is_published: !n.is_published }); toast.success(n.is_published ? 'Unpublished.' : 'Published.'); bump(); } catch (e) { toast.error(parseError(e).message); }
  };
  const replace = async (v) => {
    await api.patch(`/notes/${replacing.id}/`, toFormData({ file: v.file }));
    toast.success('File replaced.'); setReplacing(null); bump();
  };

  return (
    <Page crumbs={crumbs('Notes Management')} title="Notes" subtitle="Manage every uploaded PDF: preview, edit details, replace the file, publish or delete."
      actions={<Button as={Link} to="/admin/upload" icon="upload_file">Upload PDFs</Button>} wide>
      <div role="tablist" className="flex gap-gutter-sm border-b border-light-outline-variant">
        {[['files', 'All PDFs'], ['history', 'Upload history']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`px-gutter-md py-2 font-label text-label-lg border-b-2 -mb-px ${tab === k ? 'border-light-primary text-light-primary' : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'}`}>{l}</button>
        ))}
      </div>
      {tab === 'history' ? <History /> : (
        <ResourceManager embedded endpoint="/notes/" singular="PDF" paginated searchable canCreate={false} version={version} searchPlaceholder="Search title, subject, unit…"
          extras={async () => {
            const [branches, subjects, units] = await Promise.all([api.get('/academics/branches/'), api.get('/academics/subjects/'), api.get('/academics/units/')]);
            return { branches: branches.data, subjects: subjects.data, units: units.data };
          }}
          filters={(ctx, fv) => [
            { name: 'branch', label: 'All branches', resets: ['subject', 'unit'], options: (ctx.branches || []).map((b) => ({ value: b.id, label: b.code })) },
            { name: 'subject', label: 'All subjects', resets: ['unit'], options: (ctx.subjects || []).filter((s) => !fv.branch || String(s.branch) === String(fv.branch)).map((s) => ({ value: s.id, label: subjectLabel(s) })) },
            { name: 'unit', label: 'All units', options: (ctx.units || []).filter((u) => !fv.subject || String(u.subject) === String(fv.subject)).slice(0, 200).map((u) => ({ value: u.id, label: `${u.subject_code} · Unit ${u.number}` })) },
            { name: 'published', label: 'Any status', options: [{ value: 'true', label: 'Published' }, { value: 'false', label: 'Draft' }] },
          ]}
          toForm={(n) => ({ title: n.title, description: n.description, keywords: n.keywords, is_published: n.is_published })}
          rowActions={(n) => (
            <>
              <Button as={Link} to={`/admin/notes/${n.id}`} variant="ghost" size="sm" icon="visibility">Preview</Button>
              <Button variant="ghost" size="sm" icon="upload" onClick={() => setReplacing(n)}>Replace</Button>
              <Button variant="ghost" size="sm" icon={n.is_published ? 'unpublished' : 'publish'} onClick={() => togglePublish(n)}>{n.is_published ? 'Unpublish' : 'Publish'}</Button>
            </>
          )}
          columns={[
            { key: 'title', header: 'PDF', render: (n) => <div className="flex flex-col max-w-xs"><span className="font-label text-label-lg text-light-on-surface">{n.title}</span><span className="text-body-sm text-light-on-surface-variant truncate">{n.original_filename}</span></div> },
            { key: 'subject', header: 'Subject', render: (n) => <div className="flex flex-col"><span>{n.subject_name}</span><span className="text-body-sm text-light-on-surface-variant">{n.branch_code} · Y{n.year_number} S{n.semester_number}</span></div> },
            { key: 'unit', header: 'Unit', render: (n) => `Unit ${n.unit_number}` },
            { key: 'file_size_display', header: 'Size' },
            { key: 'view_count', header: 'Views', className: 'tabular-nums' },
            { key: 'download_count', header: 'Downloads', className: 'tabular-nums' },
            { key: 'is_published', header: 'Status', render: (n) => <Badge tone={n.is_published ? 'success' : 'warning'}>{n.is_published ? 'Published' : 'Draft'}</Badge> },
          ]}
          fields={() => [
            { name: 'title', label: 'Title', required: true },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'keywords', label: 'Keywords', hint: 'Comma separated' },
            { name: 'is_published', label: 'Published (visible to students)', type: 'checkbox' },
          ]}
        />
      )}
      <FormModal open={!!replacing} title={`Replace file – ${replacing?.title || ''}`} initial={{ file: null }} submitLabel="Replace file"
        fields={[{ name: 'file', label: 'New PDF file', type: 'file', required: true }]} onSubmit={replace} onClose={() => setReplacing(null)} />
    </Page>
  );
}
