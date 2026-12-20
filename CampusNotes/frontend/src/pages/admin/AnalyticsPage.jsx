import { crumbs } from '../../components/admin/format';
import Page, { Section } from '../../components/Page';
import Card from '../../components/ui/Card';
import DataTable from '../../components/ui/DataTable';
import StatCard from '../../components/ui/StatCard';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { CardSkeletons } from '../../components/ui/Skeleton';
import useFetch from '../../hooks/useFetch';
import api from '../../services/api';

function DownloadsChart({ data }) {
  const W = 640, H = 240, L = 36, B = 28, T = 16, R = 8;
  const max = Math.max(4, ...data.map((d) => d.downloads));
  const step = Math.ceil(max / 4);
  const top = step * 4;
  const bw = (W - L - R) / data.length;
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const total = data.reduce((s, d) => s + d.downloads, 0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Downloads per day for the last 14 days, ${total} in total`} className="w-full h-auto">
      <title>Downloads per day (last 14 days)</title>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <line x1={L} x2={W - R} y1={y(i * step)} y2={y(i * step)} className="stroke-light-outline-variant" strokeWidth="1" strokeDasharray={i ? '3 3' : '0'} />
          <text x={L - 6} y={y(i * step) + 4} textAnchor="end" className="fill-light-on-surface-variant" fontSize="11">{i * step}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const x = L + i * bw + bw * 0.18;
        const h = (H - T - B) * (d.downloads / top);
        const [, m, day] = d.date.split('-');
        return (
          <g key={d.date}>
            <rect x={x} y={y(d.downloads)} width={bw * 0.64} height={Math.max(h, d.downloads ? 2 : 0)} rx="3" className="fill-light-primary"><title>{`${d.date}: ${d.downloads} download${d.downloads === 1 ? '' : 's'}`}</title></rect>
            {d.downloads > 0 && <text x={x + bw * 0.32} y={y(d.downloads) - 4} textAnchor="middle" className="fill-light-on-surface" fontSize="10">{d.downloads}</text>}
            <text x={x + bw * 0.32} y={H - 10} textAnchor="middle" className="fill-light-on-surface-variant" fontSize="10">{`${day}/${m}`}</text>
          </g>
        );
      })}
      <text x={10} y={H / 2} transform={`rotate(-90 10 ${H / 2})`} textAnchor="middle" className="fill-light-outline" fontSize="10">Downloads</text>
    </svg>
  );
}

function BarList({ items, labelKey, valueKey, unit = '' }) {
  const max = Math.max(1, ...items.map((i) => i[valueKey]));
  return (
    <ul className="flex flex-col gap-gutter-sm">
      {items.map((i) => (
        <li key={i[labelKey]} className="grid grid-cols-[4.5rem_1fr_2.5rem] items-center gap-gutter-sm font-body text-body-md">
          <span className="font-mono text-mono-md text-light-primary truncate">{i[labelKey]}</span>
          <div className="h-3 rounded-full bg-light-surface-container overflow-hidden" role="img" aria-label={`${i[labelKey]}: ${i[valueKey]}${unit}`}>
            <div className="h-full rounded-full bg-light-primary" style={{ width: `${(i[valueKey] / max) * 100}%` }} />
          </div>
          <span className="tabular-nums text-right text-light-on-surface-variant">{i[valueKey]}</span>
        </li>
      ))}
    </ul>
  );
}

function TopNotes({ rows, empty }) {
  if (!rows.length) return <p className="font-body text-body-md text-light-on-surface-variant py-gutter-md">{empty}</p>;
  return (
    <ol className="flex flex-col divide-y divide-light-outline-variant">
      {rows.map((n, i) => (
        <li key={n.id} className="flex items-center gap-gutter-md py-2">
          <span className="w-6 text-center font-mono text-mono-md text-light-outline">{i + 1}</span>
          <div className="flex-1 min-w-0 flex flex-col"><span className="font-label text-label-lg text-light-on-surface truncate">{n.title}</span><span className="font-body text-body-sm text-light-on-surface-variant truncate">{n.subject} · {n.branch}</span></div>
          <span className="font-label text-label-lg tabular-nums text-light-primary">{n.count}</span>
        </li>
      ))}
    </ol>
  );
}

export default function AnalyticsPage() {
  const state = useFetch(() => api.get('/admin/analytics/').then((r) => r.data), []);
  const d = state.data;
  return (
    <Page crumbs={crumbs('Analytics')} title="Analytics" subtitle="How students use the notes: downloads, views and activity." wide>
      {state.loading && !d ? <CardSkeletons count={3} className="h-48" /> : state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <StatCard icon="download" label="Downloads, last 14 days" value={d.downloads_by_day.reduce((s, x) => s + x.downloads, 0)} tone="primary" />
            <StatCard icon="person_check" label="Active students, last 7 days" value={d.active_students_7d} tone="success" />
            <StatCard icon="picture_as_pdf" label="PDFs across branches" value={d.notes_by_branch.reduce((s, x) => s + x.n, 0)} tone="secondary" />
          </div>
          <Section title="Downloads per day"><Card className="!p-gutter-lg"><DownloadsChart data={d.downloads_by_day} /></Card></Section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
            <Section title="Notes by branch"><Card className="!p-gutter-lg">{d.notes_by_branch.length ? <BarList items={d.notes_by_branch} labelKey="code" valueKey="n" unit=" notes" /> : <p className="font-body text-body-md text-light-on-surface-variant">No branches yet.</p>}</Card></Section>
            <Section title="Most downloaded"><Card className="!p-gutter-md"><TopNotes rows={d.most_downloaded} empty="No downloads recorded yet." /></Card></Section>
            <Section title="Most viewed"><Card className="!p-gutter-md"><TopNotes rows={d.most_viewed} empty="No views recorded yet." /></Card></Section>
          </div>
          <Section title="Most active students">
            {d.top_students.length === 0 ? <EmptyState icon="groups" title="No student activity yet">Views and downloads by students will be ranked here.</EmptyState> : (
              <DataTable rows={d.top_students} columns={[
                { key: 'name', header: 'Student', render: (s) => <div className="flex flex-col"><span className="font-label text-label-lg">{s.name}</span><span className="font-mono text-mono-md text-light-primary">{s.student_id}</span></div> },
                { key: 'views', header: 'Notes viewed', className: 'tabular-nums' },
                { key: 'downloads', header: 'Downloads', className: 'tabular-nums' },
              ]} />
            )}
          </Section>
        </>
      )}
    </Page>
  );
}
