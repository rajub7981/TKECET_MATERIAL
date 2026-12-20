import ResourceManager from '../../components/admin/ResourceManager';
import StatusBadge from '../../components/admin/StatusBadge';
import Badge from '../../components/ui/Badge';
import { fmtDateTime } from '../../components/admin/format';
import api from '../../services/api';

const KINDS = [{ value: 'info', label: 'Announcement' }, { value: 'notes', label: 'Notes update' }, { value: 'papers', label: 'Question papers' }, { value: 'exam', label: 'Exam' }];
const TONE = { info: 'primary', notes: 'success', papers: 'secondary', exam: 'warning' };

export default function NotificationsPage() {
  return (
    <ResourceManager
      label="Notifications" title="Notifications" subtitle="Announcements appear on student and lecturer dashboards. New note uploads create one automatically."
      endpoint="/notifications/manage/" singular="notification" createLabel="New announcement" paginated
      extras={async () => {
        const [branches, subjects] = await Promise.all([api.get('/academics/branches/'), api.get('/academics/subjects/')]);
        return { branches: branches.data, subjects: subjects.data };
      }}
      initialValues={{ title: '', message: '', kind: 'info', branch: '', subject: '', is_active: true }}
      toForm={(n) => ({ title: n.title, message: n.message, kind: n.kind, branch: n.branch ?? '', subject: n.subject ?? '', is_active: n.is_active })}
      toPayload={(v) => ({ ...v, branch: v.branch || null, subject: v.subject || null })}
      columns={[
        { key: 'title', header: 'Title', render: (n) => <div className="flex flex-col max-w-md"><span className="font-label text-label-lg text-light-on-surface">{n.title}</span><span className="text-body-sm text-light-on-surface-variant line-clamp-1">{n.message}</span></div> },
        { key: 'kind', header: 'Type', render: (n) => <Badge tone={TONE[n.kind]}>{KINDS.find((k) => k.value === n.kind)?.label}</Badge> },
        { key: 'aud', header: 'Audience', render: (n) => n.branch_code || 'Everyone' },
        { key: 'created_at', header: 'Posted', render: (n) => fmtDateTime(n.created_at) },
        { key: 'is_active', header: 'Status', render: (n) => <StatusBadge active={n.is_active} on="Visible" off="Hidden" /> },
      ]}
      fields={(v, ctx) => [
        { name: 'title', label: 'Title', required: true },
        { name: 'message', label: 'Message', type: 'textarea', rows: 4 },
        { name: 'kind', label: 'Type', type: 'select', required: true, half: true, placeholder: 'Type', options: KINDS },
        { name: 'branch', label: 'Audience branch', type: 'select', half: true, placeholder: 'All branches', onChange: () => ({ subject: '' }), options: (ctx.branches || []).map((b) => ({ value: b.id, label: b.code })) },
        { name: 'subject', label: 'Related subject (optional)', type: 'select', placeholder: 'None',
          options: (ctx.subjects || []).filter((s) => !v.branch || String(s.branch) === String(v.branch)).map((s) => ({ value: s.id, label: `${s.code} · ${s.name}` })) },
        { name: 'is_active', label: 'Visible to users', type: 'checkbox' },
      ]}
    />
  );
}
