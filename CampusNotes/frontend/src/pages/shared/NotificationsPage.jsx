import Page from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Icon from '../../components/ui/Icon';
import { RowSkeletons } from '../../components/ui/Skeleton';
import { Async, EmptyState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import useBase from '../../hooks/useBase';
import useFetch from '../../hooks/useFetch';
import { notificationApi } from '../../services/endpoints';
import { timeAgo } from '../../utils/format';
import { Link } from 'react-router-dom';

const KIND = { info: ['campaign', 'primary'], notes: ['upload_file', 'success'], papers: ['quiz', 'secondary'], exam: ['event', 'warning'] };

export default function NotificationsPage() {
  const state = useFetch(() => notificationApi.list(), []);
  const toast = useToast();
  const base = useBase();
  const mark = async (n) => {
    if (n.is_read) return;
    try { await notificationApi.read(n.id); state.setData((l) => l.map((x) => (x.id === n.id ? { ...x, is_read: true } : x))); } catch { toast.error('Could not update.'); }
  };
  const markAll = async () => {
    try { await notificationApi.readAll(); state.setData((l) => l.map((x) => ({ ...x, is_read: true }))); toast.success('All marked as read'); } catch { toast.error('Could not update.'); }
  };
  const unread = (state.data || []).filter((n) => !n.is_read).length;
  return (
    <Page crumbs={[{ label: 'Notifications' }]} title="Notifications" subtitle={unread ? `${unread} unread` : 'You are all caught up.'}
      actions={unread > 0 && <Button variant="secondary" icon="done_all" onClick={markAll}>Mark all as read</Button>}>
      <Async state={state} skeleton={<RowSkeletons />} empty={<EmptyState icon="notifications" title="No notifications">Announcements and new-upload alerts appear here.</EmptyState>}>
        {(list) => (
          <div className="flex flex-col gap-gutter-sm">
            {list.map((n) => {
              const [icon, tone] = KIND[n.kind] || KIND.info;
              return (
                <Card key={n.id} className={`flex items-start gap-gutter-md ${n.is_read ? '' : 'border-light-primary/40 bg-primary-tint/20'}`}>
                  <span className={`inline-flex items-center justify-center w-10 h-10 rounded shrink-0 ${tone === 'primary' ? 'bg-primary-tint text-light-primary' : tone === 'success' ? 'bg-success-tint text-success' : tone === 'warning' ? 'bg-warning-tint text-warning' : 'bg-secondary-tint text-light-secondary'}`}><Icon name={icon} className="text-[22px]" /></span>
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-gutter-sm"><h3 className="font-title text-title-md text-light-on-surface">{n.title}</h3>{n.branch_code && <Badge tone="neutral">{n.branch_code}</Badge>}</div>
                    {n.message && <p className="font-body text-body-md text-light-on-surface-variant">{n.message}</p>}
                    <div className="flex items-center gap-gutter-md font-body text-body-sm text-light-outline">
                      <span>{timeAgo(n.created_at)}</span>
                      {n.subject && <Link to={`${base}/subjects/${n.subject}`} onClick={() => mark(n)} className="text-light-primary hover:underline">Open subject</Link>}
                    </div>
                  </div>
                  {!n.is_read && <Button variant="ghost" size="sm" onClick={() => mark(n)}>Mark read</Button>}
                </Card>
              );
            })}
          </div>
        )}
      </Async>
    </Page>
  );
}
