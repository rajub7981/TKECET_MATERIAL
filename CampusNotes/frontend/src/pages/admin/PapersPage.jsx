import { Link } from 'react-router-dom';
import ResourceManager from '../../components/admin/ResourceManager';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import api from '../../services/api';

const TYPES = [{ value: 'mid1', label: 'Mid-Term 1' }, { value: 'mid2', label: 'Mid-Term 2' }, { value: 'semester', label: 'Semester End' }, { value: 'supplementary', label: 'Supplementary' }, { value: 'model', label: 'Model Paper' }];
const subjectLabel = (s) => `${s.code} · ${s.name} (${s.branch_code} Y${s.year_number} S${s.semester_number})`;

export default function PapersPage() {
  return (
    <ResourceManager
      label="Question Papers" title="Previous Question Papers" subtitle="Upload past exam papers. Students filter them by branch, year, semester, subject, exam type and exam year."
      endpoint="/question-papers/" singular="question paper" createLabel="Upload paper" paginated searchable multipart wide
      searchPlaceholder="Search title…"
      extras={async () => {
        const [branches, subjects] = await Promise.all([api.get('/academics/branches/'), api.get('/academics/subjects/')]);
        return { branches: branches.data, subjects: subjects.data };
      }}
      initialValues={{ title: '', subject: '', exam_type: 'semester', exam_year: new Date().getFullYear(), file: null }}
      filters={(ctx, fv) => [
        { name: 'branch', label: 'All branches', resets: ['subject'], options: (ctx.branches || []).map((b) => ({ value: b.id, label: b.code })) },
        { name: 'subject', label: 'All subjects', options: (ctx.subjects || []).filter((s) => !fv.branch || String(s.branch) === String(fv.branch)).map((s) => ({ value: s.id, label: subjectLabel(s) })) },
        { name: 'exam_type', label: 'Any exam type', options: TYPES },
      ]}
      toForm={(p) => ({ title: p.title, subject: p.subject, exam_type: p.exam_type, exam_year: p.exam_year, file: null })}
      toPayload={(v) => ({ title: v.title, subject: v.subject, exam_type: v.exam_type, exam_year: v.exam_year, file: v.file || undefined })}
      rowActions={(p) => <Button as={Link} to={`/admin/papers/${p.id}/view`} variant="ghost" size="sm" icon="visibility">Preview</Button>}
      columns={[
        { key: 'title', header: 'Title', render: (p) => <div className="flex flex-col"><span className="font-label text-label-lg text-light-on-surface">{p.title}</span><span className="text-body-sm text-light-on-surface-variant">{p.original_filename}</span></div> },
        { key: 'subject', header: 'Subject', render: (p) => `${p.subject_code} · ${p.branch_code} Y${p.year_number} S${p.semester_number}` },
        { key: 'exam_type', header: 'Exam', render: (p) => <Badge tone="secondary">{p.exam_type_display}</Badge> },
        { key: 'exam_year', header: 'Year', className: 'tabular-nums' },
        { key: 'file_size_display', header: 'Size' },
        { key: 'download_count', header: 'Downloads', className: 'tabular-nums' },
      ]}
      fields={(_v, ctx, isEdit) => [
        { name: 'title', label: 'Title', required: true, placeholder: 'e.g. Python Programming – Semester End 2024' },
        { name: 'subject', label: 'Subject', type: 'select', required: true, options: (ctx.subjects || []).map((s) => ({ value: s.id, label: subjectLabel(s) })) },
        { name: 'exam_type', label: 'Exam type', type: 'select', required: true, half: true, options: TYPES },
        { name: 'exam_year', label: 'Exam year', type: 'number', min: 1990, required: true, half: true },
        { name: 'file', label: isEdit ? 'Replace PDF (optional)' : 'PDF file', type: 'file', required: !isEdit },
      ]}
    />
  );
}
