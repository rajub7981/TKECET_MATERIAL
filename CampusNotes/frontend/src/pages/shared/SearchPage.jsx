import { Link, useSearchParams } from 'react-router-dom';
import Page, { Section } from '../../components/Page';
import PdfCard from '../../components/PdfCard';
import SubjectCard from '../../components/SubjectCard';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import { RowSkeletons } from '../../components/ui/Skeleton';
import { Async, EmptyState } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import useBase from '../../hooks/useBase';
import useFetch from '../../hooks/useFetch';
import { searchApi } from '../../services/endpoints';

export default function SearchPage() {
  const [sp] = useSearchParams();
  const q = sp.get('q') || '';
  const { user } = useAuth();
  const base = useBase();
  const state = useFetch(() => searchApi.search(q), [q], { enabled: q.length >= 2 });
  const total = (d) => Object.values(d).reduce((n, a) => n + a.length, 0);

  return (
    <Page crumbs={[{ label: 'Search' }, { label: `“${q}”` }]} title={`Results for “${q}”`} subtitle="Branches, years, semesters, subjects, units and PDF notes.">
      {q.length < 2 ? <EmptyState icon="search" title="Type at least 2 characters" /> : (
        <Async state={state} skeleton={<RowSkeletons />}>
          {(d) => total(d) === 0 ? <EmptyState icon="search_off" title="Nothing found">Try a subject name, code, unit title or a keyword from the PDF title.</EmptyState> : (
            <>
              {(d.branches.length > 0 || d.years.length > 0 || d.semesters.length > 0) && (
                <Section title="Branches, years & semesters">
                  <div className="flex flex-wrap gap-gutter-sm">
                    {d.branches.map((b) => user.role === 'student'
                      ? <Link key={`b${b.id}`} to={`/student/branches/${b.id}`}><Badge tone="primary">{b.code} — {b.name}</Badge></Link>
                      : <Badge key={`b${b.id}`} tone="primary">{b.code} — {b.name}</Badge>)}
                    {d.years.map((y) => <Badge key={`y${y.id}`} tone="neutral">{y.name}</Badge>)}
                    {d.semesters.map((s) => <Badge key={`s${s.id}`} tone="neutral">{s.year_name} · Semester {s.number} (SEM {s.overall_number})</Badge>)}
                  </div>
                </Section>
              )}
              {d.subjects.length > 0 && <Section title="Subjects"><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">{d.subjects.map((s) => <SubjectCard key={s.id} subject={s} to={`${base}/subjects/${s.id}`} />)}</div></Section>}
              {d.units.length > 0 && (
                <Section title="Units"><div className="flex flex-col gap-gutter-sm">{d.units.map((u) => (
                  <Card key={u.id} as={Link} to={`${base}/subjects/${u.subject}#unit-${u.number}`} interactive className="flex items-center justify-between gap-gutter-md">
                    <div><span className="font-mono text-mono-md text-light-primary">{u.subject_code} · UNIT {u.number}</span><p className="font-title text-title-md text-light-on-surface">{u.title}</p></div>
                    <span className="font-body text-body-sm text-light-on-surface-variant">{u.subject_name}</span>
                  </Card>))}</div></Section>
              )}
              {d.notes.length > 0 && <Section title="PDF notes"><div className="flex flex-col gap-gutter-md">{d.notes.map((n) => <PdfCard key={n.id} note={n} base={base} canBookmark={user.role === 'student'} showSubject />)}</div></Section>}
            </>
          )}
        </Async>
      )}
    </Page>
  );
}
