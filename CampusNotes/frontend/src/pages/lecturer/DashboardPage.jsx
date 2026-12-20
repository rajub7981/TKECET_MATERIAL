import { Link } from 'react-router-dom';
import Page, { Section } from '../../components/Page';
import PdfCard from '../../components/PdfCard';
import SubjectCard from '../../components/SubjectCard';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import { CardSkeletons } from '../../components/ui/Skeleton';
import StatCard from '../../components/ui/StatCard';
import { Async, EmptyState } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { lecturerApi } from '../../services/endpoints';
import { timeAgo } from '../../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const state = useFetch(() => lecturerApi.dashboard(), []);
  const l = user.lecturer;
  return (
    <Page crumbs={[{ label: 'Dashboard' }]} badge={l?.employee_id} title={`Welcome, ${user.first_name || user.full_name}`}
      subtitle={[l?.designation, l?.department_name].filter(Boolean).join(' · ') || 'Faculty'}>
      <Async state={state} skeleton={<CardSkeletons count={4} className="h-24" />}>
        {(d) => (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              <StatCard icon="menu_book" label="Assigned subjects" value={d.stats.subjects} />
              <StatCard icon="school" label="Branches" value={d.stats.branches} tone="secondary" />
              <StatCard icon="picture_as_pdf" label="PDF notes" value={d.stats.notes} tone="success" />
              <StatCard icon="notifications" label="Unread alerts" value={d.stats.unread_notifications} tone="warning" />
            </section>
            <Section title="Assigned branches">
              <div className="flex flex-wrap gap-gutter-sm">{d.branches.length ? d.branches.map((b) => <Badge key={b} tone="primary">{b}</Badge>) : <span className="font-body text-body-md text-light-on-surface-variant">No branches yet.</span>}</div>
            </Section>
            <Section title="Assigned subjects" action={<Link to="/lecturer/subjects" className="font-label text-label-lg text-light-primary hover:underline">View all</Link>}>
              {d.subjects.length === 0 ? <EmptyState icon="menu_book" title="No subjects assigned">The administrator will assign your subjects.</EmptyState>
                : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">{d.subjects.slice(0, 6).map((s) => <SubjectCard key={s.id} subject={s} to={`/lecturer/subjects/${s.id}`} />)}</div>}
            </Section>
            <Section title="Latest notes in your subjects">
              {d.latest.length === 0 ? <EmptyState icon="upload_file" title="No notes uploaded yet" /> : d.latest.map((n) => <PdfCard key={n.id} note={n} base="/lecturer" showSubject />)}
            </Section>
            <Section title="Notifications" action={<Link to="/lecturer/notifications" className="font-label text-label-lg text-light-primary hover:underline">All</Link>}>
              {d.notifications.length === 0 ? <EmptyState icon="notifications" title="No notifications" /> : (
                <div className="flex flex-col gap-gutter-sm">{d.notifications.map((n) => (
                  <Card key={n.id} className="flex items-start gap-gutter-sm"><span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.is_read ? 'bg-light-outline-variant' : 'bg-light-primary'}`} /><div><p className="font-title text-title-md text-light-on-surface">{n.title}</p><p className="font-body text-body-sm text-light-on-surface-variant">{timeAgo(n.created_at)}</p></div></Card>))}</div>
              )}
            </Section>
          </>
        )}
      </Async>
    </Page>
  );
}
