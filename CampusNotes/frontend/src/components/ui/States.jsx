import Button from './Button';
import Icon from './Icon';

export function EmptyState({ icon = 'inbox', title, children, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-gutter-sm py-section px-gutter-md border border-dashed border-light-outline-variant rounded-lg bg-light-surface-container-low/50">
      <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container text-light-on-surface-variant"><Icon name={icon} className="text-[24px]" /></span>
      <h3 className="font-title text-title-md text-light-on-surface">{title}</h3>
      {children && <p className="font-body text-body-md text-light-on-surface-variant max-w-md text-pretty">{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center text-center gap-gutter-sm py-section px-gutter-md rounded-lg bg-light-error-container/40 border border-light-error/30">
      <Icon name="error" className="text-[28px] text-light-error" />
      <h3 className="font-title text-title-md text-light-on-surface">Could not load this page</h3>
      <p className="font-body text-body-md text-light-on-surface-variant">{message || 'Please try again.'}</p>
      {onRetry && <Button variant="secondary" icon="refresh" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

/** Standard loading / error / empty / content switch. */
export function Async({ state, skeleton, empty, children }) {
  if (state.loading && !state.data) return skeleton;
  if (state.error) return <ErrorState message={state.error} onRetry={state.reload} />;
  const data = state.data;
  if (empty && (Array.isArray(data) ? data.length === 0 : false)) return empty;
  return children(data);
}
