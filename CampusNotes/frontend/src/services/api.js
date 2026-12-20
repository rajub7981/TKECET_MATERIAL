import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const KEY = 'cn-auth';

export const tokenStore = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  set(t) { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* storage unavailable */ } },
  clear() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } },
};

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const { access } = tokenStore.get();
  if (access) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

let refreshing = null;
let onAuthLost = () => {};
export const setAuthLostHandler = (fn) => { onAuthLost = fn; };

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config;
    const isAuthCall = original?.url?.includes('/auth/login') || original?.url?.includes('/auth/refresh');
    if (error.response?.status === 401 && !original._retry && !isAuthCall) {
      const { refresh } = tokenStore.get();
      if (refresh) {
        original._retry = true;
        try {
          refreshing = refreshing || axios.post(`${API_URL}/auth/refresh/`, { refresh }).finally(() => { refreshing = null; });
          const { data } = await refreshing;
          tokenStore.set({ access: data.access, refresh: data.refresh || refresh });
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        } catch { /* fall through */ }
      }
      tokenStore.clear();
      onAuthLost();
    }
    return Promise.reject(error);
  },
);

/** Turn any API error into a readable message (and a field->message map for forms). */
export function parseError(err, fallback = 'Something went wrong. Please try again.') {
  const res = err?.response;
  if (!res) return { message: err?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the backend running?' : fallback, fields: {} };
  const d = res.data;
  if (d && typeof d === 'object' && !(d instanceof Blob)) {
    const fields = {};
    const src = d.errors && typeof d.errors === 'object' ? d.errors : null;
    if (src) {
      for (const [k, v] of Object.entries(src)) fields[k] = Array.isArray(v) ? v.join(' ') : typeof v === 'string' ? v : JSON.stringify(v);
      const first = Object.entries(fields)[0];
      const msg = fields.non_field_errors || (first ? (first[0] === 'detail' ? first[1] : `${prettify(first[0])}: ${first[1]}`) : d.detail);
      return { message: msg || fallback, fields };
    }
    if (d.detail) return { message: String(d.detail), fields };
  }
  if (res.status === 403) return { message: 'You do not have permission to do that.', fields: {} };
  if (res.status === 404) return { message: 'Not found.', fields: {} };
  return { message: fallback, fields: {} };
}
const prettify = (s) => s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** Fetch a protected PDF as a Blob (the API never exposes public file URLs). */
export async function fetchBlob(path, params, onProgress) {
  const res = await api.get(path, { params, responseType: 'blob', onDownloadProgress: onProgress });
  return res.data;
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename || 'document.pdf';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default api;
