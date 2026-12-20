export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`cn-skeleton rounded ${className}`} aria-hidden="true" />;
}
export function CardSkeletons({ count = 6, className = 'h-32' }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md" role="status" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => <Skeleton key={i} className={`${className} rounded-md`} />)}
    </div>
  );
}
export function RowSkeletons({ count = 5 }) {
  return <div className="flex flex-col gap-gutter-sm" role="status" aria-label="Loading">{Array.from({ length: count }).map((_, i) => <Skeleton key={i} className="h-16 rounded-md" />)}</div>;
}
