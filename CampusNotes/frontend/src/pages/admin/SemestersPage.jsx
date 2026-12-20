import ResourceManager from '../../components/admin/ResourceManager';
import StatusBadge from '../../components/admin/StatusBadge';
import api from '../../services/api';

export default function SemestersPage() {
  return (
    <ResourceManager
      label="Semester Management" title="Semesters" subtitle="Each year has Semester 1 and 2. The overall number (SEM 1–8) is derived automatically."
      endpoint="/academics/semesters/" singular="semester" createLabel="Add semester" activeToggle
      extras={async () => ({ years: (await api.get('/academics/years/')).data })}
      initialValues={{ year: '', number: '1', is_active: true }}
      filters={(ctx) => [{ name: 'year', label: 'All years', options: (ctx.years || []).map((y) => ({ value: y.id, label: y.name })) }]}
      columns={[
        { key: 'overall_number', header: 'Overall', render: (r) => <span className="font-mono text-mono-md text-light-primary">SEM {r.overall_number}</span> },
        { key: 'year_name', header: 'Academic year' },
        { key: 'label', header: 'Semester' },
        { key: 'is_active', header: 'Status', render: (r) => <StatusBadge active={r.is_active} /> },
      ]}
      fields={(_v, ctx) => [
        { name: 'year', label: 'Academic year', type: 'select', required: true, half: true, options: (ctx.years || []).map((y) => ({ value: y.id, label: y.name })) },
        { name: 'number', label: 'Semester in year', type: 'select', required: true, half: true, options: [{ value: 1, label: 'Semester 1' }, { value: 2, label: 'Semester 2' }] },
        { name: 'is_active', label: 'Active', type: 'checkbox' },
      ]}
    />
  );
}
