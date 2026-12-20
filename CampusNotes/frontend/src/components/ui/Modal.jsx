import { useEffect } from 'react';
import Button from './Button';
import Icon from './Icon';

export default function Modal({ open, title, onClose, children, footer, wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-gutter-md">
      <div className="absolute inset-0 bg-light-scrim/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title}
        className={`relative w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} max-h-[92vh] flex flex-col bg-light-surface border border-light-outline-variant rounded-t-lg sm:rounded-lg shadow-xl`}>
        <div className="flex items-center justify-between px-gutter-lg py-gutter-md border-b border-light-outline-variant">
          <h2 className="font-headline text-headline-sm text-light-on-surface">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="w-8 h-8 inline-flex items-center justify-center rounded text-light-on-surface-variant hover:bg-light-surface-container"><Icon name="close" className="text-[20px]" /></button>
        </div>
        <div className="px-gutter-lg py-gutter-md overflow-y-auto">{children}</div>
        {footer && <div className="px-gutter-lg py-gutter-md border-t border-light-outline-variant flex justify-end gap-gutter-sm">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', danger = true, loading, onConfirm, onClose }) {
  return (
    <Modal open={open} title={title} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <p className="font-body text-body-md text-light-on-surface-variant">{message}</p>
    </Modal>
  );
}
