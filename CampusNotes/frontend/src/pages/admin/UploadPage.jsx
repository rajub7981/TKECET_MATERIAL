import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { crumbs } from '../../components/admin/format';
import Page, { Section } from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { CheckField, SelectField, TextArea, TextField } from '../../components/ui/Fields';
import Icon from '../../components/ui/Icon';
import { ErrorState } from '../../components/ui/States';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../context/ToastContext';
import { HOME, useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import api, { parseError } from '../../services/api';

const fmtSize = (n) => (n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const baseName = (name) => name.replace(/\.pdf$/i, '');
let seq = 0;

export default function UploadPage() {
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const boot = useFetch(async () => {
    if (!isAdmin) return (await api.get('/notes/upload-options/')).data;
    const [branches, years, system] = await Promise.all([
      api.get('/academics/branches/'), api.get('/academics/years/'), api.get('/admin/system/'),
    ]);
    return { branches: branches.data, years: years.data, max_upload_mb: system.data.max_upload_mb };
  }, [isAdmin]);
  const [sel, setSel] = useState({ branch: '', year: '', semester: '', subject: '', unit: '' });
  const [typedTarget, setTypedTarget] = useState({ subject: '', unit: '' });
  const [meta, setMeta] = useState({ description: '', keywords: '', publish: true });
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const input = useRef(null);

  const yearOptions = boot.data?.years || [];
  const semesterOptions = isAdmin
    ? undefined
    : (boot.data?.semesters || []).filter((s) => !sel.year || String(s.year) === sel.year);
  const yearObj = yearOptions.find((y) => String(y.id) === sel.year);
  const semesters = useFetch(
    () => api.get('/academics/semesters/', { params: { year: sel.year } }).then((r) => r.data),
    [sel.year], { enabled: isAdmin && !!sel.year },
  );
  const semesterList = isAdmin ? (semesters.data || []) : (semesterOptions || []);
  const semObj = semesterList.find((s) => String(s.id) === sel.semester);
  const adminSubjects = useFetch(
    () => api.get('/academics/subjects/', { params: { branch: sel.branch, year: yearObj.number, semester: semObj.number } }).then((r) => r.data),
    [sel.branch, sel.year, sel.semester], { enabled: isAdmin && !!(sel.branch && yearObj && semObj) },
  );
  const subjectList = isAdmin
    ? (adminSubjects.data || [])
    : (boot.data?.subjects || []).filter((s) => (
      (!sel.branch || String(s.branch) === sel.branch)
      && (!sel.year || String(s.year) === sel.year)
      && (!sel.semester || String(s.semester) === sel.semester)
    ));
  const adminUnits = useFetch(
    () => api.get('/academics/units/', { params: { subject: sel.subject } }).then((r) => r.data),
    [sel.subject], { enabled: isAdmin && !!sel.subject },
  );
  const typedSubject = subjectList.find((s) => s.name.trim().toLowerCase() === typedTarget.subject.trim().toLowerCase());
  const unitList = isAdmin
    ? (adminUnits.data || [])
    : (boot.data?.units || []).filter((u) => String(u.subject) === String(typedSubject?.id));

  const choose = (name, value) => {
    setSel((s) => {
      const order = ['branch', 'year', 'semester', 'subject', 'unit'];
      const next = { ...s, [name]: value };
      order.slice(order.indexOf(name) + 1).forEach((k) => { next[k] = ''; });
      return next;
    });
    if (!isAdmin && ['branch', 'year', 'semester'].includes(name)) setTypedTarget({ subject: '', unit: '' });
  };

  const maxMb = boot.data?.max_upload_mb || 50;
  const addFiles = (list) => {
    const incoming = [...list].map((file) => {
      let error = '';
      if (!/\.pdf$/i.test(file.name)) error = 'Only PDF files are allowed.';
      else if (file.size === 0) error = 'The file is empty.';
      else if (file.size > maxMb * 1024 * 1024) error = `Larger than the ${maxMb} MB limit.`;
      return { id: ++seq, file, title: baseName(file.name), status: error ? 'invalid' : 'ready', progress: 0, error };
    });
    setFiles((cur) => [...cur, ...incoming.filter((n) => !cur.some((c) => c.file.name === n.file.name && c.file.size === n.file.size))]);
    if (input.current) input.current.value = '';
  };
  const patchFile = (id, patch) => setFiles((cur) => cur.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const preview = (f) => {
    const url = URL.createObjectURL(f.file);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  const pending = files.filter((f) => f.status === 'ready' || f.status === 'error');
  const targetReady = isAdmin
    ? !!sel.unit
    : !!(sel.branch && sel.year && sel.semester && typedTarget.subject.trim() && typedTarget.unit.trim());
  const canUpload = targetReady && pending.length > 0 && pending.every((f) => f.title.trim()) && !busy;

  const upload = async () => {
    setBusy(true);
    let ok = 0;
    for (const f of pending) {
      patchFile(f.id, { status: 'uploading', progress: 0, error: '' });
      const fd = new FormData();
      if (isAdmin) fd.append('unit', sel.unit);
      else {
        fd.append('branch', sel.branch);
        fd.append('academic_year', sel.year);
        fd.append('semester', sel.semester);
        fd.append('subject_name', typedTarget.subject.trim());
        fd.append('unit_title', typedTarget.unit.trim());
      }
      fd.append('title', f.title.trim()); fd.append('description', meta.description);
      fd.append('keywords', meta.keywords);
      if (isAdmin) fd.append('is_published', meta.publish ? 'true' : 'false');
      fd.append('file', f.file);
      try {
        const { data } = await api.post('/notes/', fd, { onUploadProgress: (e) => patchFile(f.id, { progress: e.total ? Math.round((e.loaded / e.total) * 100) : 50 }) });
        patchFile(f.id, { status: isAdmin ? 'done' : 'submitted', progress: 100, noteId: data.id }); ok += 1;
      } catch (e) { patchFile(f.id, { status: 'error', error: parseError(e, 'Upload failed.').message }); }
    }
    setBusy(false);
    if (ok) toast.success(isAdmin
      ? `${ok} PDF${ok > 1 ? 's' : ''} uploaded.`
      : `${ok} PDF${ok > 1 ? 's' : ''} submitted for admin review.`);
    if (ok < pending.length) toast.error('Some files could not be uploaded. See the list for details.');
  };

  const opts = useMemo(() => ({
    branch: (boot.data?.branches || []).map((b) => ({ value: b.id, label: `${b.code} – ${b.name}` })),
    year: yearOptions.map((y) => ({ value: y.id, label: y.name })),
    semester: semesterList.map((s) => ({ value: s.id, label: `Semester ${s.number}` })),
    subject: subjectList.map((s) => ({ value: s.id, label: `${s.code} · ${s.name}` })),
    unit: unitList.map((u) => ({ value: u.id, label: `Unit ${u.number} – ${u.title}` })),
  }), [boot.data, yearOptions, semesterList, subjectList, unitList]);
  const datalistId = `upload-${user.role}-options`;

  const pageCrumbs = isAdmin ? crumbs('PDF Upload') : [{ label: user.role === 'student' ? 'Student' : 'Lecturer', to: HOME[user.role] }, { label: 'Upload Notes' }];
  const title = isAdmin ? 'Upload PDF notes' : 'Submit PDF notes';
  if (boot.loading && !boot.data) return <Page crumbs={pageCrumbs} title={title}><Skeleton className="h-64 rounded-md" /></Page>;
  if (boot.error) return <Page crumbs={pageCrumbs} title={title}><ErrorState message={boot.error} onRetry={boot.reload} /></Page>;

  const doneCount = files.filter((f) => f.status === 'done').length;
  const submittedCount = files.filter((f) => f.status === 'submitted').length;
  const completed = (f) => f.status === 'done' || f.status === 'submitted';

  return (
    <Page crumbs={pageCrumbs} title={title}
      subtitle={isAdmin ? 'Choose where the notes belong, then add one or more PDF files.' : 'Submit your course notes for administrator review.'}
      actions={isAdmin && <Button as={Link} to="/admin/notes" variant="secondary" icon="folder_open">Manage notes</Button>}>
      <Section title="1. Where do these notes belong?">
        <Card className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md !p-gutter-lg">
          <SelectField label="Branch" required options={opts.branch} value={sel.branch} disabled={busy} onChange={(e) => choose('branch', e.target.value)} />
          <SelectField label="Academic year" required options={opts.year} value={sel.year} disabled={busy || !sel.branch} onChange={(e) => choose('year', e.target.value)} />
          <SelectField label="Semester" required options={opts.semester} value={sel.semester} disabled={busy || !sel.year} onChange={(e) => choose('semester', e.target.value)} />
          {isAdmin ? <>
            <SelectField label="Subject" required options={opts.subject} value={sel.subject} disabled={busy || !sel.semester}
              placeholder={adminSubjects.loading ? 'Loading…' : subjectList.length ? 'Select…' : 'No subjects here'} onChange={(e) => choose('subject', e.target.value)} />
            <SelectField label="Unit" required options={opts.unit} value={sel.unit} disabled={busy || !sel.subject}
              placeholder={adminUnits.loading ? 'Loading…' : unitList.length ? 'Select…' : 'No units – add some first'} onChange={(e) => choose('unit', e.target.value)} />
          </> : <>
            <datalist id={`${datalistId}-subjects`}>
              {subjectList.map((s) => <option key={s.id} value={s.name} />)}
            </datalist>
            <TextField label="Subject name" list={`${datalistId}-subjects`} required disabled={busy || !sel.semester}
              placeholder="Type a subject name" value={typedTarget.subject}
              hint={user.role === 'student' ? 'Type a subject or choose a suggestion; new subjects go to admin review.' : 'Type a subject assigned to you; new units go to admin review.'}
              onChange={(e) => setTypedTarget({ subject: e.target.value, unit: '' })} />
            <datalist id={`${datalistId}-units`}>
              {unitList.map((u) => <option key={u.id} value={u.title} />)}
            </datalist>
            <TextField label="Unit name" list={`${datalistId}-units`} required disabled={busy || !typedTarget.subject.trim()}
              placeholder="Type a unit name" value={typedTarget.unit}
              onChange={(e) => setTypedTarget((target) => ({ ...target, unit: e.target.value }))} />
          </>}
          {sel.semester && isAdmin && !subjectList.length && <p className="lg:col-span-5 font-body text-body-sm text-warning">
            No subjects are available for this selection.{isAdmin && <> <Link className="underline" to="/admin/subjects">Add a subject</Link> first.</>}
          </p>}
          {isAdmin && sel.subject && !unitList.length && <p className="lg:col-span-5 font-body text-body-sm text-warning">
            This subject has no units.{isAdmin ? <> <Link className="underline" to="/admin/units">Add units</Link> first.</> : ' Ask an administrator to add units first.'}
          </p>}
        </Card>
      </Section>

      <Section title="2. Details shared by these PDFs">
        <Card className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md !p-gutter-lg">
          <TextArea label="Description" className="sm:col-span-2" value={meta.description} disabled={busy} onChange={(e) => setMeta({ ...meta, description: e.target.value })} />
          <TextField label="Keywords" hint="Comma separated, helps students find these notes" value={meta.keywords} disabled={busy} onChange={(e) => setMeta({ ...meta, keywords: e.target.value })} />
          {isAdmin ? <div className="flex flex-col justify-center gap-1">
            <CheckField label="Publish immediately" checked={meta.publish} disabled={busy} onChange={(e) => setMeta({ ...meta, publish: e.target.checked })} />
            <span className="font-body text-body-sm text-light-on-surface-variant">{meta.publish ? 'Students are notified and can open the PDFs right away.' : 'Saved as draft. Preview it in Notes Management, then publish.'}</span>
          </div> : <p className="sm:col-span-2 font-body text-body-sm text-light-on-surface-variant">Submissions stay private until an administrator reviews and publishes them.</p>}
        </Card>
      </Section>

      <Section title="3. PDF files" action={<Button variant="secondary" icon="attach_file" disabled={busy} onClick={() => input.current?.click()}>Choose PDFs</Button>}>
        <input ref={input} type="file" multiple accept="application/pdf,.pdf" className="sr-only" aria-label="Choose PDF files" onChange={(e) => addFiles(e.target.files)} />
        {files.length === 0 ? (
          <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
            className="flex flex-col items-center gap-gutter-sm py-section border-2 border-dashed border-light-outline-variant rounded-lg bg-light-surface-container-low/50 hover:border-light-primary hover:bg-primary-tint/20 transition-colors duration-state-change">
            <Icon name="cloud_upload" className="text-[32px] text-light-primary" />
            <span className="font-title text-title-md text-light-on-surface">Click to choose PDFs or drop them here</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">PDF only · up to {maxMb} MB each · multiple files allowed</span>
          </button>
        ) : (
          <ul className="flex flex-col gap-gutter-sm">
            {files.map((f) => (
              <li key={f.id} className="flex flex-col gap-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
                <div className="flex flex-wrap items-center gap-gutter-md">
                  <Icon name="picture_as_pdf" className="text-[24px] text-light-error" />
                  <div className="flex-1 min-w-[12rem]">
                    <input aria-label={`Title for ${f.file.name}`} value={f.title} disabled={f.status === 'uploading' || completed(f)} onChange={(e) => patchFile(f.id, { title: e.target.value })}
                      className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-lg focus:border-light-primary focus:ring-1 focus:ring-light-primary" />
                    <span className="font-body text-body-sm text-light-on-surface-variant">{f.file.name} · {fmtSize(f.file.size)}</span>
                  </div>
                  {f.status === 'done' && <Badge tone="success">Uploaded</Badge>}
                  {f.status === 'submitted' && <Badge tone="warning">Pending review</Badge>}
                  {f.status === 'uploading' && <Badge tone="primary">{f.progress}%</Badge>}
                  {f.status === 'error' && <Badge tone="error">Failed</Badge>}
                  {f.status === 'invalid' && <Badge tone="error">Invalid</Badge>}
                  {f.status === 'ready' && <Badge tone="neutral">Ready</Badge>}
                  <div className="flex gap-1">
                    {f.status !== 'invalid' && <Button variant="ghost" size="sm" icon="visibility" onClick={() => preview(f)}>Preview</Button>}
                    {f.status === 'done' && <Button as={Link} to={`/admin/notes/${f.noteId}`} variant="ghost" size="sm" icon="open_in_new">Open</Button>}
                    {f.status !== 'uploading' && !completed(f) && <Button variant="ghost" size="sm" icon="close" aria-label={`Remove ${f.file.name}`} onClick={() => setFiles((c) => c.filter((x) => x.id !== f.id))} />}
                  </div>
                </div>
                {(f.status === 'uploading' || completed(f)) && (
                  <div className="h-1.5 rounded-full bg-light-surface-container overflow-hidden" role="progressbar" aria-valuenow={f.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Upload progress for ${f.file.name}`}>
                    <div className={`h-full ${completed(f) ? 'bg-success' : 'bg-light-primary'} transition-all`} style={{ width: `${f.progress}%` }} />
                  </div>
                )}
                {f.error && <p role="alert" className="font-body text-body-sm text-light-error">{f.error}</p>}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant pt-gutter-lg">
        <span className="font-body text-body-md text-light-on-surface-variant">
          {isAdmin && doneCount ? `${doneCount} uploaded this session.` : submittedCount ? `${submittedCount} submitted for review.` : !targetReady ? 'Complete the course, subject and unit fields to enable uploading.' : `${pending.length} file(s) ready.`}
        </span>
        <div className="flex gap-gutter-sm">
          {files.length > 0 && !busy && <Button variant="secondary" onClick={() => setFiles((c) => c.filter((f) => f.status === 'uploading'))}>Clear list</Button>}
          <Button icon="upload" loading={busy} disabled={!canUpload} onClick={upload}>
            {isAdmin ? (meta.publish ? 'Upload & publish' : 'Upload as draft') : 'Submit for review'}
          </Button>
        </div>
      </div>
    </Page>
  );
}
