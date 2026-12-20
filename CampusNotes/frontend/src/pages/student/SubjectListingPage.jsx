import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Page from '../../components/Page';
import SubjectCard from '../../components/SubjectCard';
import { SelectField } from '../../components/ui/Fields';
import { CardSkeletons } from '../../components/ui/Skeleton';
import { Async, EmptyState } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { academicsApi } from '../../services/endpoints';
import { yearLabel } from '../../utils/format';

export default function SubjectListingPage() {
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const s = user.student;
  const branch = sp.get('branch') || String(s?.branch || '');
  const year = sp.get('year') || String(s?.year_number || '1');
  const semester = sp.get('semester') || String(s?.semester_number || '1');

  const branches = useFetch(() => academicsApi.branches(), []);
  const subjects = useFetch(() => academicsApi.subjects({ branch, year, semester }), [branch, year, semester], { enabled: !!branch });
  const b = useMemo(() => branches.data?.find((x) => String(x.id) === branch), [branches.data, branch]);
  const update = (k) => (e) => { const n = new URLSearchParams(sp); n.set('branch', branch); n.set('year', year); n.set('semester', semester); n.set(k, e.target.value); setSp(n); };

  return (
    <Page
      crumbs={[
        { label: 'Branches', to: '/student/branches' },
        { label: b?.code || '…', mono: true, to: `/student/branches/${branch}` },
        { label: yearLabel(Number(year)), to: `/student/branches/${branch}` },
        { label: `Semester ${semester}` },
      ]}
      title="Subjects"
      subtitle={b ? `${b.name} · ${yearLabel(Number(year))} · Semester ${semester}` : undefined}
    >
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md bg-light-surface-container-low/50 border border-light-outline-variant rounded-lg p-gutter-md">
        <SelectField label="Branch" value={branch} onChange={update('branch')} placeholder="Choose branch" options={(branches.data || []).map((x) => ({ value: x.id, label: `${x.code} — ${x.name}` }))} />
        <SelectField label="Academic year" value={year} onChange={update('year')} options={[1, 2, 3, 4].map((n) => ({ value: n, label: yearLabel(n) }))} />
        <SelectField label="Semester" value={semester} onChange={update('semester')} options={[1, 2].map((n) => ({ value: n, label: `Semester ${n}` }))} />
      </section>

      {!branch ? <EmptyState icon="school" title="Choose a branch">Select a branch above to see its subjects.</EmptyState> : (
        <Async state={subjects} skeleton={<CardSkeletons count={6} className="h-44" />}
          empty={<EmptyState icon="menu_book" title="No subjects configured yet">There are no subjects for this branch, year and semester. The administrator adds them from the admin panel.</EmptyState>}>
          {(list) => (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {list.map((sub) => <SubjectCard key={sub.id} subject={sub} to={`/student/subjects/${sub.id}`} />)}
            </section>
          )}
        </Async>
      )}
    </Page>
  );
}
