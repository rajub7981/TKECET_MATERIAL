import { useParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import PdfCard from '../../components/PdfCard';
import Page from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { RowSkeletons } from '../../components/ui/Skeleton';
import { Async } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import useBase from '../../hooks/useBase';
import useFetch from '../../hooks/useFetch';
import { notesApi } from '../../services/endpoints';
import { yearLabel } from '../../utils/format';

export function subjectCrumbs(subject, role, base) {
  if (role === 'student') {
    const q = `branch=${subject.branch}&year=${subject.year_number}&semester=${subject.semester_number}`;
    return [
      { label: 'Branches', to: '/student/branches' },
      { label: subject.branch_code, mono: true, to: `/student/branches/${subject.branch}` },
      { label: yearLabel(subject.year_number), to: `/student/subjects?${q}` },
      { label: `Semester ${subject.semester_number}`, to: `/student/subjects?${q}` },
    ];
  }
  return [{ label: 'My Subjects', to: `${base}/subjects` }];
}

export default function SubjectNotesPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const base = useBase();
  const state = useFetch(() => notesApi.subjectNotes(id), [id]);
  const student = user.role === 'student';

  return (
    <Page
      crumbs={state.data ? [...subjectCrumbs(state.data.subject, user.role, base), { label: state.data.subject.name }] : [{ label: 'Subject' }]}
      title={state.data?.subject.name || 'Subject'}
      subtitle={state.data ? 'Unit-wise study materials. Open a PDF to read it here, or download it.' : undefined}
      actions={state.data && user.role !== 'admin' && <Button as={Link} to={`${base}/assistant?subject=${id}`} variant="secondary" icon="smart_toy">Ask AI about this subject</Button>}
    >
      <Async state={state} skeleton={<RowSkeletons count={6} />}>
        {({ subject, units }) => (
          <>
            <section className="flex flex-wrap items-center gap-gutter-sm">
              <Badge tone="solid" className="font-mono">{subject.code}</Badge>
              <Badge tone="neutral">{subject.branch_code} · {subject.branch_name}</Badge>
              <Badge tone="neutral">{yearLabel(subject.year_number)}</Badge>
              <Badge tone="neutral">Semester {subject.semester_number}</Badge>
              <Badge tone="primary">{units.length} units</Badge>
              <Badge tone="secondary">{subject.pdf_count} PDFs</Badge>
            </section>
            {units.length === 0 && <p className="font-body text-body-md text-light-on-surface-variant">No units have been configured for this subject yet.</p>}
            {units.map((u) => (
              <section key={u.id} id={`unit-${u.number}`} className="flex flex-col gap-gutter-md">
                <div className="flex items-baseline gap-gutter-sm border-b border-light-outline-variant pb-2">
                  <span className="font-mono text-mono-md text-light-primary">UNIT {u.number}</span>
                  <h2 className="font-headline text-headline-sm text-light-on-surface">{u.title}</h2>
                  <span className="ml-auto font-body text-body-sm text-light-on-surface-variant tabular-nums">{u.notes.length} PDF{u.notes.length === 1 ? '' : 's'}</span>
                </div>
                {u.notes.length === 0 ? (
                  <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-md rounded-md border border-dashed border-light-outline-variant text-light-on-surface-variant font-body text-body-md">
                    <Icon name="folder_off" className="text-[20px]" />No Notes Available for this Unit.
                  </div>
                ) : u.notes.map((n) => <PdfCard key={n.id} note={n} base={base} canBookmark={student} />)}
              </section>
            ))}
          </>
        )}
      </Async>
    </Page>
  );
}
