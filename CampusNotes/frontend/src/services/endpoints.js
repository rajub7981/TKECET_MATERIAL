import api, { fetchBlob, saveBlob } from './api';

const get = (url, params) => api.get(url, { params }).then((r) => r.data);
const post = (url, body, cfg) => api.post(url, body, cfg).then((r) => r.data);

export const authApi = {
  login: (body) => post('/auth/login/', body),
  register: (body) => post('/auth/register/', body),
  registerOptions: () => get('/auth/register-options/'),
  logout: (refresh) => post('/auth/logout/', { refresh }).catch(() => {}),
  me: () => get('/auth/me/'),
  updateMe: (body) => api.patch('/auth/me/', body).then((r) => r.data),
  changePassword: (body) => post('/auth/change-password/', body),
};

export const academicsApi = {
  branches: () => get('/academics/branches/'),
  years: () => get('/academics/years/'),
  semesters: (params) => get('/academics/semesters/', params),
  subjects: (params) => get('/academics/subjects/', params),
  subject: (id) => get(`/academics/subjects/${id}/`),
  units: (params) => get('/academics/units/', params),
  overview: (branch) => get('/academics/overview/', { branch }),
};

export const notesApi = {
  subjectNotes: (id) => get(`/notes/subject/${id}/`),
  list: (params) => get('/notes/', params),
  get: (id) => get(`/notes/${id}/`),
  latest: () => get('/notes/latest/'),
  blob: (id, onProgress) => fetchBlob(`/notes/${id}/file/`, undefined, onProgress),
  download: async (note) => saveBlob(await fetchBlob(`/notes/${note.id}/file/`, { download: 1 }), note.original_filename),
};

export const paperApi = {
  list: (params) => get('/question-papers/', params),
  get: (id) => get(`/question-papers/${id}/`),
  blob: (id) => fetchBlob(`/question-papers/${id}/file/`),
  download: async (p) => saveBlob(await fetchBlob(`/question-papers/${p.id}/file/`, { download: 1 }), p.original_filename),
};

export const studentApi = {
  dashboard: () => get('/student/dashboard/'),
  bookmarks: () => get('/bookmarks/'),
  addBookmark: (note) => post('/bookmarks/', { note }),
  removeBookmark: (note) => api.delete(`/bookmarks/${note}/`),
  recent: () => get('/recent/'),
  clearRecent: () => api.delete('/recent/'),
};

export const lecturerApi = { dashboard: () => get('/lecturer/dashboard/') };

export const notificationApi = {
  list: () => get('/notifications/'),
  unread: () => get('/notifications/unread-count/'),
  read: (id) => post(`/notifications/${id}/read/`),
  readAll: () => post('/notifications/read-all/'),
};

export const searchApi = { search: (q) => get('/search/', { q }) };

export const aiApi = {
  status: () => get('/ai/status/'),
  ask: (body) => post('/ai/ask/', body),
};
