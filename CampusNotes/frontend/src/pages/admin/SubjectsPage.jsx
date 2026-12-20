import ResourceManager from '../../components/admin/ResourceManager';
import StatusBadge from '../../components/admin/StatusBadge';
import api from '../../services/api';

export default function SubjectsPage() {
  return (
    <ResourceManager
      label="Subject Management" title="Subjects" subtitle="Subjects belong to a branch and a semester. Students only see subjects for the branch, year and semester they select."
      endpoint="/academics/subjects/" singular="subject" createLabel="Add subject" activeToggle searchable searchPlaceholder="Search name, code, keyword…"
      extras={async () => {
        const [branches, semesters] = await Promise.all([api.get('/academics/branches/'), api.get('/academics/semesters/')]);
        return { branches: branches.data, semesters: semesters.data };
      }}
      initialValues={{ code: '', name: '', branch: '', semester: '', credits: 3, description: '', keywords: '', is_active: true }}
      filters={(ctx) => [
        { name: 'branch', label: 'All branches', options: (ctx.branches || []).map((b) => ({ value: b.id, label: b.code })) },
        { name: 'year', label: 'All years', options: [1, 2, 3, 4].map((n) => ({ value: n, label: `Year ${n}` })) },
        { name: 'semester', label: 'Any semester', options: [{ value: 1, label: 'Semester 1' }, { value: 2, label: 'Semester 2' }] },
      ]}
      columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-mono-md text-light-primary">{r.code}</span> },
        { key: 'name', header: 'Subject' },
        { key: 'branch_code', header: 'Branch' },
        { key: 'sem', header: 'Year · Sem', render: (r) => `Year ${r.year_number} · Sem ${r.semester_number}` },
        { key: 'units_count', header: 'Units', className: 'tabular-nums' },
        { key: 'pdf_count', header: 'PDFs', className: 'tabular-nums' },
        { key: 'is_active', header: 'Status', render: (r) => <StatusBadge active={r.is_active} /> },
      ]}
      fields={(_v, ctx) => [
        { name: 'code', label: 'Subject code', required: true, half: true },
        { name: 'credits', label: 'Credits', type: 'number', min: 0, half: true },
        { name: 'name', label: 'Subject name', required: true },
        { name: 'branch', label: 'Branch', type: 'select', required: true, half: true, options: (ctx.branches || []).map((b) => ({ value: b.id, label: `${b.code} – ${b.name}` })) },
        { name: 'semester', label: 'Year · Semester', type: 'select', required: true, half: true,
          options: (ctx.semesters || []).map((s) => ({ value: s.id, label: `Year ${s.year_number} · Sem ${s.number}` })) },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'keywords', label: 'Keywords', hint: 'Comma separated, used by search' },
        { name: 'is_active', label: 'Active', type: 'checkbox' },
      ]}
    />
  );
}
