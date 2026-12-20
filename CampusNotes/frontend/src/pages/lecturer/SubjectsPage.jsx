import Page, { Section } from '../../components/Page';
import SubjectCard from '../../components/SubjectCard';
import { CardSkeletons } from '../../components/ui/Skeleton';
import { Async, EmptyState } from '../../components/ui/States';
import useFetch from '../../hooks/useFetch';
import { academicsApi } from '../../services/endpoints';
import { yearLabel } from '../../utils/format';

export default function SubjectsPage() {
  const state = useFetch(() => academicsApi.subjects(), []);
  const group = (list) => list.reduce((acc, s) => {
    const key = `${s.branch_code} · ${yearLabel(s.year_number)} · Semester ${s.semester_number}`;
    (acc[key] = acc[key] || []).push(s); return acc;
  }, {});
  return (
    <Page crumbs={[{ label: 'My Subjects' }]} title="My subjects" subtitle="Subjects assigned to you, grouped by branch, year and semester. Notes are read-only for lecturers.">
      <Async state={state} skeleton={<CardSkeletons count={6} className="h-44" />} empty={<EmptyState icon="menu_book" title="No subjects assigned yet">Ask the administrator to assign your subjects.</EmptyState>}>
        {(list) => Object.entries(group(list)).map(([title, subs]) => (
          <Section key={title} title={title}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">{subs.map((s) => <SubjectCard key={s.id} subject={s} to={`/lecturer/subjects/${s.id}`} />)}</div>
          </Section>
        ))}
      </Async>
    </Page>
  );
}
