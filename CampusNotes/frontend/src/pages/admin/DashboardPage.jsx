import { Link } from 'react-router-dom';
import { crumbs, fmtDateTime } from '../../components/admin/format';
import Page, { Section } from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Icon from '../../components/ui/Icon';
import StatCard from '../../components/ui/StatCard';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { CardSkeletons, RowSkeletons } from '../../components/ui/Skeleton';
import useFetch from '../../hooks/useFetch';
import api from '../../services/api';

const STATS = [
  ['total_students', 'Total students', 'groups', 'primary', '/admin/students'],
  ['total_lecturers', 'Total lecturers', 'co_present', 'secondary', '/admin/lecturers'],
  ['total_branches', 'Branches', 'school', 'success', '/admin/branches'],
  ['total_subjects', 'Subjects', 'menu_book', 'warning', '/admin/subjects'],
  ['total_units', 'Units', 'format_list_numbered', 'primary', '/admin/units'],
  ['total_notes', 'Uploaded PDF notes', 'picture_as_pdf', 'secondary', '/admin/notes'],
  ['total_question_papers', 'Question papers', 'quiz', 'success', '/admin/papers'],
  ['total_downloads', 'Total downloads', 'download', 'warning', '/admin/analytics'],
];
const LINKS = [
  ['/admin/upload', 'upload_file', 'Upload PDF notes', 'Add notes to a unit'],
  ['/admin/students', 'person_add', 'Manage students', 'Create or deactivate accounts'],
  ['/admin/subjects', 'library_add', 'Configure curriculum', 'Subjects and units'],
  ['/admin/notifications', 'campaign', 'Post an announcement', 'Notify students'],
];
const TONE = { uploaded: 'success', replaced: 'primary', updated: 'neutral', published: 'success', unpublished: 'warning', deleted: 'error' };

export default function DashboardPage() {
  const stats = useFetch(() => api.get('/admin/stats/').then((r) => r.data), []);
  const history = useFetch(() => api.get('/notes/history/').then((r) => r.data), []);
  return (
    <Page crumbs={crumbs('Dashboard')} title="Admin dashboard" subtitle="Platform overview and quick actions." badge="Administrator">
      {stats.loading && !stats.data ? <CardSkeletons count={8} className="h-24" /> : stats.error ? <ErrorState message={stats.error} onRetry={stats.reload} /> : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md" aria-label="Statistics">
          {STATS.map(([key, label, icon, tone, to]) => (
            <Link key={key} to={to} className="rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary hover:opacity-90"><StatCard icon={icon} label={label} value={stats.data[key]?.toLocaleString()} tone={tone} /></Link>
          ))}
        </section>
      )}
      <Section title="Quick actions">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          {LINKS.map(([to, icon, title, hint]) => (
            <Card key={to} as={Link} to={to} interactive className="flex items-start gap-gutter-md">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-primary-tint text-light-primary shrink-0"><Icon name={icon} className="text-[20px]" /></span>
              <span className="flex flex-col"><span className="font-title text-title-md text-light-on-surface">{title}</span><span className="font-body text-body-sm text-light-on-surface-variant">{hint}</span></span>
            </Card>
          ))}
        </div>
      </Section>
      <Section title="Recent upload activity" action={<Link to="/admin/notes" className="font-label text-label-lg text-light-primary hover:underline">View all</Link>}>
        {history.loading && !history.data ? <RowSkeletons count={4} /> : history.error ? <ErrorState message={history.error} onRetry={history.reload} /> : history.data.length === 0 ? (
          <EmptyState icon="history" title="No activity yet">Upload your first PDF to see it here.</EmptyState>
        ) : (
          <ul className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-md bg-light-surface-container-lowest">
            {history.data.slice(0, 8).map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-gutter-md px-gutter-md py-3">
                <Badge tone={TONE[h.action]}>{h.action_display}</Badge>
                <div className="flex-1 min-w-[12rem] flex flex-col"><span className="font-label text-label-lg text-light-on-surface">{h.note_title}</span><span className="font-body text-body-sm text-light-on-surface-variant">{h.context}</span></div>
                <span className="font-body text-body-sm text-light-on-surface-variant">{h.user_name || 'System'} · {fmtDateTime(h.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </Page>
  );
}
