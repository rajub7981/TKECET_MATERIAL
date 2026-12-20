import ResourceManager from '../../components/admin/ResourceManager';
import StatusBadge from '../../components/admin/StatusBadge';

export default function YearsPage() {
  return (
    <ResourceManager
      label="Academic Years" title="Academic Years" subtitle="The years of study offered across all branches (normally 1st to 4th year)."
      endpoint="/academics/years/" singular="academic year" createLabel="Add academic year" activeToggle
      initialValues={{ number: '', name: '', is_active: true }}
      columns={[
        { key: 'number', header: 'Year #', className: 'tabular-nums' },
        { key: 'name', header: 'Name' },
        { key: 'is_active', header: 'Status', render: (r) => <StatusBadge active={r.is_active} /> },
      ]}
      fields={() => [
        { name: 'number', label: 'Year number', type: 'number', min: 1, required: true, half: true },
        { name: 'name', label: 'Name', required: true, half: true, placeholder: '1st Year' },
        { name: 'is_active', label: 'Active', type: 'checkbox' },
      ]}
    />
  );
}
