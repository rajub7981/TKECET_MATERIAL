import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Page from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { SelectField, TextField } from '../../components/ui/Fields';
import Icon from '../../components/ui/Icon';
import Pagination from '../../components/ui/Pagination';
import { RowSkeletons } from '../../components/ui/Skeleton';
import { Async, EmptyState } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import useBase from '../../hooks/useBase';
import useFetch from '../../hooks/useFetch';
import { parseError } from '../../services/api';
import { academicsApi, paperApi } from '../../services/endpoints';
import { fmtDate, yearLabel } from '../../utils/format';

const EXAMS = [['mid1', 'Mid-Term 1'], ['mid2', 'Mid-Term 2'], ['semester', 'Semester End'], ['supplementary', 'Supplementary'], ['model', 'Model Paper']];

export default function PapersPage() {
  const { user } = useAuth();
  const base = useBase();
  const toast = useToast();
  const s = user.student;
  const [f, setF] = useState({ branch: s ? String(s.branch) : '', year: s ? String(s.year_number) : '', semester: s ? String(s.semester_number) : '', subject: '', exam_type: '', exam_year: '' });
  const [page, setPage] = useState(1);
  const branches = useFetch(() => academicsApi.branches(), [], { enabled: user.role === 'student' });
  const subjects = useFetch(() => academicsApi.subjects({ branch: f.branch || undefined, year: f.year || undefined, semester: f.semester || undefined }), [f.branch, f.year, f.semester]);
  const papers = useFetch(() => paperApi.list({ ...f, page }), [f, page]);
  useEffect(() => setPage(1), [f]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value, ...(['branch', 'year', 'semester'].includes(k) ? { subject: '' } : {}) }));
  const dl = async (p) => { try { await paperApi.download(p); toast.success('Download started'); } catch (e) { toast.error(parseError(e, 'Download failed.').message); } };

  return (
    <Page crumbs={[{ label: 'Question Papers' }]} title="Previous question papers" subtitle="Practise with past exam papers. Preview them here or download a copy.">
      <section className="grid grid-cols-2 lg:grid-cols-6 gap-gutter-md bg-light-surface-container-low/50 border border-light-outline-variant rounded-lg p-gutter-md items-end">
        {user.role === 'student' && <SelectField label="Branch" value={f.branch} onChange={set('branch')} placeholder="All" options={(branches.data || []).map((b) => ({ value: b.id, label: b.code }))} />}
        <SelectField label="Year" value={f.year} onChange={set('year')} placeholder="All" options={[1, 2, 3, 4].map((n) => ({ value: n, label: yearLabel(n) }))} />
        <SelectField label="Semester" value={f.semester} onChange={set('semester')} placeholder="All" options={[1, 2].map((n) => ({ value: n, label: `Semester ${n}` }))} />
        <SelectField label="Subject" value={f.subject} onChange={set('subject')} placeholder="All" options={(subjects.data || []).map((x) => ({ value: x.id, label: x.name }))} />
        <SelectField label="Exam type" value={f.exam_type} onChange={set('exam_type')} placeholder="All" options={EXAMS.map(([v, l]) => ({ value: v, label: l }))} />
        <TextField label="Exam year" type="number" min="2000" max="2100" value={f.exam_year} onChange={set('exam_year')} placeholder="e.g. 2025" />
      </section>
      <Async state={papers} skeleton={<RowSkeletons />}>
        {(data) => data.results.length === 0 ? <EmptyState icon="quiz" title="No question papers found">Try changing the filters.</EmptyState> : (
          <>
            <div className="flex flex-col gap-gutter-md">
              {data.results.map((p) => (
                <Card key={p.id} className="flex flex-col md:flex-row md:items-center gap-gutter-md">
                  <span className="hidden md:inline-flex items-center justify-center w-11 h-11 rounded bg-secondary-tint text-light-secondary shrink-0"><Icon name="quiz" className="text-[24px]" /></span>
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <span className="font-mono text-mono-md text-light-primary">{p.subject_code} · {p.branch_code}</span>
                    <Link to={`${base}/papers/${p.id}/view`} className="font-title text-title-md text-light-on-surface hover:text-light-primary">{p.title}</Link>
                    <div className="flex flex-wrap gap-gutter-sm items-center font-body text-body-sm text-light-on-surface-variant">
                      <Badge tone="secondary">{p.exam_type_display} {p.exam_year}</Badge>
                      <span>{p.subject_name}</span><span>{p.file_size_display}</span><span>Added {fmtDate(p.created_at)}</span>
                    </div>
                  </div>
                  <div className="flex gap-gutter-sm">
                    <Button as={Link} to={`${base}/papers/${p.id}/view`} size="sm" icon="visibility">Preview</Button>
                    <Button variant="secondary" size="sm" icon="download" onClick={() => dl(p)}>Download</Button>
                  </div>
                </Card>
              ))}
            </div>
            <Pagination page={page} count={data.count} onPage={setPage} />
          </>
        )}
      </Async>
    </Page>
  );
}
