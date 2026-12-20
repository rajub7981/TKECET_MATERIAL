export const fmtDate = (v) => (v ? new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
export const fmtDateTime = (v) => (v ? new Date(v).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–');

/** Build multipart FormData from a plain object (Files kept, booleans as 'true'/'false', null/undefined skipped). */
export function toFormData(obj) {
  const fd = new FormData();
  Object.entries(obj).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (v instanceof File) fd.append(k, v);
    else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false');
    else fd.append(k, String(v));
  });
  return fd;
}

export const crumbs = (label) => [{ label: 'Admin', to: '/admin' }, { label }];
