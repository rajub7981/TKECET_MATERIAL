import { useEffect, useState } from 'react';
import Page from '../../components/Page';
import PdfCard from '../../components/PdfCard';
import { SearchInput, SelectField } from '../../components/ui/Fields';
import Pagination from '../../components/ui/Pagination';
import { RowSkeletons } from '../../components/ui/Skeleton';
import { Async, EmptyState } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import useDebounce from '../../hooks/useDebounce';
import useFetch from '../../hooks/useFetch';
import { academicsApi, notesApi } from '../../services/endpoints';
import { yearLabel } from '../../utils/format';

export default function MaterialsPage() {
  const { user } = useAuth();
  const s = user.student;
  const [f, setF] = useState({ branch: String(s.branch), year: String(s.year_number), semester: String(s.semester_number), subject: '' });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounce(q);
  const branches = useFetch(() => academicsApi.branches(), []);
  const subjects = useFetch(() => academicsApi.subjects({ branch: f.branch, year: f.year, semester: f.semester }), [f.branch, f.year, f.semester], { enabled: !!f.branch });
  const notes = useFetch(() => notesApi.list({ ...f, q: dq, page, ordering: 'latest' }), [f.branch, f.year, f.semester, f.subject, dq, page]);
  useEffect(() => setPage(1), [f, dq]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value, ...(k !== 'subject' ? { subject: '' } : {}) }));

  return (
    <Page crumbs={[{ label: 'Study Materials' }]} title="Study materials" subtitle="Every PDF for the selected branch, year and semester." wide>
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md bg-light-surface-container-low/50 border border-light-outline-variant rounded-lg p-gutter-md items-end">
        <SelectField label="Branch" value={f.branch} onChange={set('branch')} options={(branches.data || []).map((b) => ({ value: b.id, label: b.code }))} />
        <SelectField label="Year" value={f.year} onChange={set('year')} options={[1, 2, 3, 4].map((n) => ({ value: n, label: yearLabel(n) }))} />
        <SelectField label="Semester" value={f.semester} onChange={set('semester')} options={[1, 2].map((n) => ({ value: n, label: `Semester ${n}` }))} />
        <SelectField label="Subject" value={f.subject} onChange={set('subject')} placeholder="All subjects" options={(subjects.data || []).map((x) => ({ value: x.id, label: x.name }))} />
        <SearchInput value={q} onChange={setQ} placeholder="Filter by title…" />
      </section>
      <Async state={notes} skeleton={<RowSkeletons />} empty={<EmptyState icon="folder_off" title="No notes found">Nothing has been uploaded for this selection yet.</EmptyState>}>
        {(data) => data.results.length === 0 ? <EmptyState icon="folder_off" title="No notes found">Nothing has been uploaded for this selection yet.</EmptyState> : (
          <>
            <div className="flex flex-col gap-gutter-md">{data.results.map((n) => <PdfCard key={n.id} note={n} base="/student" canBookmark showSubject />)}</div>
            <Pagination page={page} count={data.count} onPage={setPage} />
          </>
        )}
      </Async>
    </Page>
  );
}
