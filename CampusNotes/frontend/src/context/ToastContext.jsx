import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import Icon from '../components/ui/Icon';

const ToastContext = createContext({ toast: () => {} });
export const useToast = () => useContext(ToastContext);

const STYLES = {
  success: ['bg-success-tint text-success border-success/30', 'check_circle'],
  error: ['bg-light-error-container text-light-on-error-container border-light-error/30', 'error'],
  info: ['bg-primary-tint text-light-primary border-light-primary/30', 'info'],
};

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const dismiss = useCallback((id) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const toast = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, message, type }]);
    setTimeout(() => dismiss(id), type === 'error' ? 6000 : 3500);
  }, [dismiss]);
  const value = useMemo(() => ({
    toast, success: (m) => toast(m, 'success'), error: (m) => toast(m, 'error'), info: (m) => toast(m, 'info'),
  }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-gutter-sm max-w-sm" role="status" aria-live="polite">
        {items.map((t) => {
          const [cls, icon] = STYLES[t.type];
          return (
            <div key={t.id} className={`flex items-start gap-gutter-sm px-gutter-md py-3 rounded-md border shadow-lg font-body text-body-md ${cls}`}>
              <Icon name={icon} className="text-[20px] mt-0.5" />
              <span className="flex-1">{t.message}</span>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="opacity-70 hover:opacity-100"><Icon name="close" className="text-[18px]" /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
