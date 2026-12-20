import Button from './Button';

export default function Pagination({ page, count, pageSize = 20, onPage }) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-gutter-md pt-gutter-md">
      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">Page {page} of {pages} · {count} total</span>
      <div className="flex gap-gutter-sm">
        <Button variant="secondary" size="sm" icon="chevron_left" disabled={page <= 1} onClick={() => onPage(page - 1)}>Prev</Button>
        <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}
