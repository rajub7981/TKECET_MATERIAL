import ResourceManager from '../../components/admin/ResourceManager';
import api from '../../services/api';

const subjectLabel = (s) => `${s.code} · ${s.name} (${s.branch_code} Y${s.year_number} S${s.semester_number})`;

export default function UnitsPage() {
  return (
    <ResourceManager
      label="Unit Management" title="Units" subtitle="Units (lessons) of each subject. Subjects can have any number of units."
      endpoint="/academics/units/" singular="unit" createLabel="Add unit" searchable={false} activeToggle
      extras={async () => {
        const [branches, subjects] = await Promise.all([api.get('/academics/branches/'), api.get('/academics/subjects/')]);
        return { branches: branches.data, subjects: subjects.data };
      }}
      initialValues={{ branch: '', subject: '', number: '', title: '', description: '', is_active: true }}
      filters={(ctx, fv) => [
        { name: 'branch', label: 'All branches', local: true, resets: ['subject'], options: (ctx.branches || []).map((b) => ({ value: b.id, label: b.code })) },
        { name: 'subject', label: 'All subjects',
          options: (ctx.subjects || []).filter((s) => !fv.branch || String(s.branch) === String(fv.branch)).map((s) => ({ value: s.id, label: subjectLabel(s) })) },
      ]}
      toForm={(row, ctx) => ({ ...row, branch: (ctx.subjects || []).find((s) => s.id === row.subject)?.branch ?? '' })}
      toPayload={(v) => ({ subject: v.subject, number: v.number, title: v.title, description: v.description })}
      columns={[
        { key: 'subject_code', header: 'Subject', render: (r) => <><span className="font-mono text-mono-md text-light-primary">{r.subject_code}</span> <span className="text-light-on-surface-variant">{r.subject_name}</span></> },
        { key: 'number', header: 'Unit #', className: 'tabular-nums' },
        { key: 'title', header: 'Title' },
        { key: 'is_active', header: 'Status', render: (r) => r.is_active ? 'Active' : 'Inactive' },
        { key: 'pdf_count', header: 'PDFs', className: 'tabular-nums' },
      ]}
      fields={(_v, ctx) => [
        { name: 'branch', label: 'Branch', type: 'select', half: true, required: true, onChange: () => ({ subject: '' }),
          options: (ctx.branches || []).map((b) => ({ value: b.id, label: b.code })) },
        { name: 'subject', label: 'Subject', type: 'select', half: true, required: true,
          options: (vals) => (ctx.subjects || []).filter((s) => String(s.branch) === String(vals.branch)).map((s) => ({ value: s.id, label: subjectLabel(s) })) },
        { name: 'number', label: 'Unit number', type: 'number', min: 1, half: true, required: true },
        { name: 'title', label: 'Unit title', half: true, required: true },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'is_active', label: 'Active', type: 'checkbox' },
      ]}
    />
  );
}
