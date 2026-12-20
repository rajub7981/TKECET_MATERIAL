import { Link } from 'react-router-dom';
import Page from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Icon from '../../components/ui/Icon';
import { CardSkeletons } from '../../components/ui/Skeleton';
import { Async, EmptyState } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { academicsApi } from '../../services/endpoints';

export default function BranchesPage() {
  const { user } = useAuth();
  const branches = useFetch(() => academicsApi.branches(), []);
  const mine = user.student?.branch;
  return (
    <Page crumbs={[{ label: 'Branches' }]} title="Branches" subtitle="Pick a branch to browse its years, semesters and subjects. Your registered profile stays unchanged.">
      <Async state={branches} skeleton={<CardSkeletons count={8} className="h-28" />}
        empty={<EmptyState icon="school" title="No branches yet">The administrator has not added any branches.</EmptyState>}>
        {(list) => (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {list.map((b) => (
              <Link key={b.id} to={`/student/branches/${b.id}`} data-component-id="card-interactive"
                className={`bg-light-surface-container-lowest rounded-md p-gutter-md flex flex-col gap-gutter-xs transition-colors duration-state-change hover:bg-primary-tint/20 ${b.id === mine ? 'border-2 border-light-primary' : 'border border-light-outline-variant hover:border-light-primary'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-md text-light-primary">{b.code}</span>
                  {b.id === mine ? <span className="font-label text-label-sm text-light-secondary">Your branch</span> : <Icon name="arrow_forward" className="text-[18px] text-light-outline" />}
                </div>
                <span className="font-title text-title-md text-light-on-surface">{b.name}</span>
              </Link>
            ))}
          </section>
        )}
      </Async>
      {mine && <Badge tone="neutral" className="self-start">Registered: {user.student.branch_code} · Year {user.student.year_number} · Semester {user.student.semester_number}</Badge>}
    </Page>
  );
}
