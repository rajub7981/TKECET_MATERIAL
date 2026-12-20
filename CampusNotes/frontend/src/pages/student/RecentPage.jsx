import { useState } from 'react';
import Page from '../../components/Page';
import PdfCard from '../../components/PdfCard';
import Button from '../../components/ui/Button';
import { RowSkeletons } from '../../components/ui/Skeleton';
import { Async, EmptyState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import { studentApi } from '../../services/endpoints';
import { timeAgo } from '../../utils/format';

export default function RecentPage() {
  const state = useFetch(() => studentApi.recent(), []);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const clear = async () => {
    setBusy(true);
    try { await studentApi.clearRecent(); state.setData([]); toast.success('History cleared'); } catch { toast.error('Could not clear history.'); } finally { setBusy(false); }
  };
  return (
    <Page crumbs={[{ label: 'Recent Notes' }]} title="Recent notes" subtitle="PDFs you opened lately."
      actions={state.data?.length > 0 && <Button variant="secondary" icon="delete_sweep" loading={busy} onClick={clear}>Clear history</Button>}>
      <Async state={state} skeleton={<RowSkeletons />} empty={<EmptyState icon="history" title="No recent notes">Open a PDF and it will appear here.</EmptyState>}>
        {(list) => <div className="flex flex-col gap-gutter-md">{list.map((n) => (
          <div key={n.id} className="flex flex-col gap-1">
            <span className="font-body text-body-sm text-light-on-surface-variant">Viewed {timeAgo(n.viewed_at)}</span>
            <PdfCard note={n} base="/student" canBookmark showSubject />
          </div>
        ))}</div>}
      </Async>
    </Page>
  );
}
