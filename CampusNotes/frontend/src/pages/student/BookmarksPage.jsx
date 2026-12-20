import Page from '../../components/Page';
import PdfCard from '../../components/PdfCard';
import { RowSkeletons } from '../../components/ui/Skeleton';
import { Async, EmptyState } from '../../components/ui/States';
import useFetch from '../../hooks/useFetch';
import { studentApi } from '../../services/endpoints';

export default function BookmarksPage() {
  const state = useFetch(() => studentApi.bookmarks(), []);
  return (
    <Page crumbs={[{ label: 'Bookmarks' }]} title="Bookmarks" subtitle="PDF notes you saved for quick access.">
      <Async state={state} skeleton={<RowSkeletons />} empty={<EmptyState icon="bookmark" title="No bookmarks yet">Tap the bookmark icon on any PDF to save it here.</EmptyState>}>
        {(list) => <div className="flex flex-col gap-gutter-md">{list.map((n) => (
          <PdfCard key={n.id} note={n} base="/student" canBookmark showSubject onBookmarkChange={(note, on) => { if (!on) state.setData((l) => l.filter((x) => x.id !== note.id)); }} />
        ))}</div>}
      </Async>
    </Page>
  );
}
