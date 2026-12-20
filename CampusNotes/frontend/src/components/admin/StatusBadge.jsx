import Badge from '../ui/Badge';

export default function StatusBadge({ active, on = 'Active', off = 'Inactive' }) {
  return <Badge tone={active ? 'success' : 'neutral'}>{active ? on : off}</Badge>;
}
