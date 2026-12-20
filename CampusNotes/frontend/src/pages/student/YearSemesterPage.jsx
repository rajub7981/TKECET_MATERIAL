import { Link, useParams } from 'react-router-dom';
import Page from '../../components/Page';
import Button from '../../components/ui/Button';
import { CardSkeletons } from '../../components/ui/Skeleton';
import { Async } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { academicsApi } from '../../services/endpoints';
import { yearLabel } from '../../utils/format';

const YEAR_TAGS = { 1: 'Foundation', 2: 'Core Fundamentals', 3: 'Specialization', 4: 'Electives & Project' };

/** Recreation of the Stitch "Academic Year & Semester Selection" screen (4 years x 2 semesters). */
export function SemesterCard({ to, sem, active }) {
  return (
    <Link to={to} data-component-id="card-interactive" data-component-type="card" data-component-variant="interactive"
      className={`bg-light-surface-container-lowest rounded-md p-gutter-md flex flex-col gap-gutter-xs hover:bg-primary-tint/20 transition-colors duration-state-change ${active ? 'border-2 border-light-primary' : 'border border-light-outline-variant hover:border-light-primary'}`}>
      {active ? (
        <div className="flex items-center justify-between">
          <span className="font-mono text-mono-md text-light-primary">SEM {sem.overall_number}</span>
          <span className="font-label text-label-sm text-light-secondary">Active</span>
        </div>
      ) : <span className="font-mono text-mono-md text-light-primary">SEM {sem.overall_number}</span>}
      <span className="font-title text-title-md text-light-on-surface">Semester {sem.number}</span>
      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">{sem.subject_count} Subject{sem.subject_count === 1 ? '' : 's'} · {sem.unit_count} Unit{sem.unit_count === 1 ? '' : 's'}</span>
    </Link>
  );
}

export default function YearSemesterPage() {
  const { branchId } = useParams();
  const { user } = useAuth();
  const branches = useFetch(() => academicsApi.branches(), []);
  const overview = useFetch(() => academicsApi.overview(branchId), [branchId]);
  const branch = branches.data?.find((b) => String(b.id) === branchId);
  const mine = user.student && String(user.student.branch) === branchId ? user.student : null;
  const semCount = (overview.data || []).reduce((n, y) => n + y.semesters.length, 0);

  return (
    <Page
      crumbs={[{ label: 'Branches', to: '/student/branches' }, { label: branch?.code || '…', mono: true, to: undefined }, { label: 'Year & Semester' }]}
      badge={overview.data ? `B.Tech · ${overview.data.length} Years · ${semCount} Semesters` : undefined}
      title="Academic Year & Semester"
      subtitle={branch ? `Select a semester under ${branch.name} (${branch.code}) to view its subjects.` : 'Select a semester to view its subjects.'}
      actions={<Button as={Link} to="/student/branches" variant="secondary" icon="swap_horiz">Change Branch</Button>}
    >
      <Async state={overview} skeleton={<CardSkeletons count={4} className="h-48" />}>
        {(years) => (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            {years.map((y) => {
              const current = mine && mine.academic_year === y.id;
              return (
                <div key={y.id} className={`rounded-lg p-gutter-lg flex flex-col gap-gutter-md ${current ? 'bg-primary-tint/30 border border-light-primary/40' : 'bg-light-surface-container-low/50 border border-light-outline-variant'}`}>
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-headline-md text-light-on-surface">{y.name || yearLabel(y.number)}</h2>
                    {current ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm">Current Year</span>
                      : <span className="font-label text-label-sm text-light-on-surface-variant">{YEAR_TAGS[y.number] || ''}</span>}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    {y.semesters.map((s) => (
                      <SemesterCard key={s.id} sem={s} active={current && mine.semester === s.id}
                        to={`/student/subjects?branch=${branchId}&year=${y.number}&semester=${s.number}`} />
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </Async>
    </Page>
  );
}
