import ResourceManager from '../../components/admin/ResourceManager';
import StatusBadge from '../../components/admin/StatusBadge';

export default function BranchesPage() {
  return (
    <ResourceManager
      label="Branch Management" title="Branches" subtitle="Branches shown to students are managed here. Deactivate instead of deleting to hide a branch."
      endpoint="/academics/branches/" singular="branch" createLabel="Add branch" activeToggle searchable={false}
      initialValues={{ code: '', name: '', description: '', display_order: 0, is_active: true }}
      columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-mono-md text-light-primary">{r.code}</span> },
        { key: 'name', header: 'Name' },
        { key: 'display_order', header: 'Order', className: 'tabular-nums' },
        { key: 'is_active', header: 'Status', render: (r) => <StatusBadge active={r.is_active} /> },
      ]}
      fields={() => [
        { name: 'code', label: 'Code', required: true, half: true, hint: 'e.g. CSE, MECH' },
        { name: 'display_order', label: 'Display order', type: 'number', half: true, min: 0 },
        { name: 'name', label: 'Full name', required: true },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'is_active', label: 'Active (visible to students)', type: 'checkbox' },
      ]}
    />
  );
}
