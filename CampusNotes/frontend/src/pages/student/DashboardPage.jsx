import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Page, { Section } from '../../components/Page';
import PdfCard from '../../components/PdfCard';
import SubjectCard from '../../components/SubjectCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { SelectField } from '../../components/ui/Fields';
import Icon from '../../components/ui/Icon';
import { CardSkeletons } from '../../components/ui/Skeleton';
import StatCard from '../../components/ui/StatCard';
import { Async, EmptyState } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { academicsApi, studentApi } from '../../services/endpoints';
import { timeAgo, yearLabel } from '../../utils/format';

function QuickBrowse() {
  const nav = useNavigate();
  const { user } = useAuth();
  const s = user.student;
  const branches = useFetch(() => academicsApi.branches(), []);
  const [f, setF] = useState({ branch: String(s.branch), year: String(s.year_number), semester: String(s.semester_number) });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Card className="grid grid-cols-1 sm:grid-cols-4 gap-gutter-md items-end">
      <SelectField label="Branch" value={f.branch} onChange={set('branch')} options={(branches.data || []).map((b) => ({ value: b.id, label: b.code }))} />
      <SelectField label="Year" value={f.year} onChange={set('year')} options={[1, 2, 3, 4].map((n) => ({ value: n, label: yearLabel(n) }))} />
      <SelectField label="Semester" value={f.semester} onChange={set('semester')} options={[1, 2].map((n) => ({ value: n, label: `Semester ${n}` }))} />
      <Button icon="arrow_forward" onClick={() => nav(`/student/subjects?branch=${f.branch}&year=${f.year}&semester=${f.semester}`)}>Show subjects</Button>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const state = useFetch(() => studentApi.dashboard(), []);
  const s = user.student;

  return (
    <Page crumbs={[{ label: 'Dashboard' }]} badge={`${s.branch_code} · Year ${s.year_number} · Sem ${s.semester_number}`}
      title={`Welcome back, ${user.first_name || user.full_name}`}
      subtitle={`${s.branch_name} · Student ID ${s.student_id}`}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 2) nav(`/student/search?q=${encodeURIComponent(q.trim())}`); }} className="relative">
        <Icon name="search" className="text-[20px] absolute left-4 top-1/2 -translate-y-1/2 text-light-outline" />
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search notes" placeholder="Search subjects, units, PDFs, keywords…"
          className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low pl-12 py-3 font-body text-body-lg focus:border-light-primary focus:ring-1 focus:ring-light-primary" />
      </form>

      <Async state={state} skeleton={<CardSkeletons count={4} className="h-24" />}>
        {(d) => (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              <StatCard icon="menu_book" label="Subjects this semester" value={d.stats.subjects} />
              <StatCard icon="picture_as_pdf" label="PDFs available" value={d.stats.available_notes} tone="secondary" />
              <StatCard icon="bookmark" label="Bookmarks" value={d.stats.bookmarks} tone="success" />
              <StatCard icon="notifications" label="Unread alerts" value={d.stats.unread_notifications} tone="warning" />
            </section>

            <Section title="Browse another branch, year or semester"><QuickBrowse /></Section>

            <Section title="Your subjects" action={<Link className="font-label text-label-lg text-light-primary hover:underline" to={`/student/subjects?branch=${s.branch}&year=${s.year_number}&semester=${s.semester_number}`}>View all</Link>}>
              {d.subjects.length === 0 ? <EmptyState icon="menu_book" title="No subjects configured for your semester yet">The administrator will add them soon. You can browse other semesters meanwhile.</EmptyState> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">{d.subjects.map((x) => <SubjectCard key={x.id} subject={x} to={`/student/subjects/${x.id}`} />)}</div>
              )}
            </Section>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-xl">
              <Section title="Recently viewed" action={<Link className="font-label text-label-lg text-light-primary hover:underline" to="/student/recent">All</Link>}>
                {d.recent.length === 0 ? <EmptyState icon="history" title="Nothing viewed yet">Notes you open appear here.</EmptyState>
                  : d.recent.map((n) => <PdfCard key={n.id} note={n} base="/student" canBookmark showSubject />)}
              </Section>
              <Section title="Bookmarked notes" action={<Link className="font-label text-label-lg text-light-primary hover:underline" to="/student/bookmarks">All</Link>}>
                {d.bookmarks.length === 0 ? <EmptyState icon="bookmark" title="No bookmarks">Tap the bookmark icon on any PDF to save it.</EmptyState>
                  : d.bookmarks.map((n) => <PdfCard key={n.id} note={n} base="/student" canBookmark showSubject />)}
              </Section>
            </div>

            <Section title="Latest uploaded notes">
              {d.latest.length === 0 ? <EmptyState icon="upload_file" title="No notes uploaded yet" />
                : d.latest.map((n) => <PdfCard key={n.id} note={n} base="/student" canBookmark showSubject />)}
            </Section>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-xl">
              <Section title="Notifications" action={<Link className="font-label text-label-lg text-light-primary hover:underline" to="/student/notifications">All</Link>}>
                {d.notifications.length === 0 ? <EmptyState icon="notifications" title="You are all caught up" /> : (
                  <div className="flex flex-col gap-gutter-sm">
                    {d.notifications.map((n) => (
                      <Card key={n.id} className="flex items-start gap-gutter-sm">
                        <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.is_read ? 'bg-light-outline-variant' : 'bg-light-primary'}`} />
                        <div className="min-w-0"><p className="font-title text-title-md text-light-on-surface">{n.title}</p><p className="font-body text-body-sm text-light-on-surface-variant">{timeAgo(n.created_at)}</p></div>
                      </Card>
                    ))}
                  </div>
                )}
              </Section>
              <Section title="Previous question papers" action={<Link className="font-label text-label-lg text-light-primary hover:underline" to="/student/papers">All</Link>}>
                {d.question_papers.length === 0 ? <EmptyState icon="quiz" title="No papers yet">Question papers for your semester will show here.</EmptyState> : (
                  <div className="flex flex-col gap-gutter-sm">
                    {d.question_papers.map((p) => (
                      <Card key={p.id} as={Link} to={`/student/papers/${p.id}/view`} interactive className="flex items-center justify-between gap-gutter-sm">
                        <div className="min-w-0"><p className="font-title text-title-md text-light-on-surface truncate">{p.title}</p><p className="font-body text-body-sm text-light-on-surface-variant">{p.subject_name}</p></div>
                        <Badge tone="secondary">{p.exam_type_display} {p.exam_year}</Badge>
                      </Card>
                    ))}
                  </div>
                )}
              </Section>
            </div>

            <Card as={Link} to="/student/assistant" interactive className="flex items-center gap-gutter-md">
              <span className="inline-flex items-center justify-center w-12 h-12 rounded bg-secondary-tint text-light-secondary"><Icon name="smart_toy" className="text-[26px]" /></span>
              <div className="flex-1"><p className="font-headline text-headline-sm text-light-on-surface">AI Study Assistant</p><p className="font-body text-body-md text-light-on-surface-variant">Ask doubts, get summaries, MCQs and practice questions — answered from your uploaded notes.</p></div>
              <Icon name="arrow_forward" className="text-light-primary" />
            </Card>
          </>
        )}
      </Async>
    </Page>
  );
}
