import AppShell from './AppShell';

const GROUPS = [
  { label: 'Overview', items: [
    { to: '/admin', icon: 'dashboard', label: 'Dashboard', end: true },
    { to: '/admin/analytics', icon: 'monitoring', label: 'Analytics' },
  ] },
  { label: 'People', items: [
    { to: '/admin/students', icon: 'groups', label: 'Student Management' },
    { to: '/admin/lecturers', icon: 'co_present', label: 'Lecturer Management' },
  ] },
  { label: 'Curriculum', items: [
    { to: '/admin/branches', icon: 'school', label: 'Branch Management' },
    { to: '/admin/years', icon: 'calendar_month', label: 'Academic Years' },
    { to: '/admin/semesters', icon: 'date_range', label: 'Semester Management' },
    { to: '/admin/subjects', icon: 'menu_book', label: 'Subject Management' },
    { to: '/admin/units', icon: 'format_list_numbered', label: 'Unit Management' },
  ] },
  { label: 'Content', items: [
    { to: '/admin/notes', icon: 'folder_open', label: 'Notes Management' },
    { to: '/admin/upload', icon: 'upload_file', label: 'PDF Upload' },
    { to: '/admin/papers', icon: 'quiz', label: 'Question Papers' },
    { to: '/admin/notifications', icon: 'campaign', label: 'Notifications' },
  ] },
  { label: 'System', items: [{ to: '/admin/settings', icon: 'settings', label: 'Settings' }] },
];

export default function AdminLayout() { return <AppShell groups={GROUPS} role="admin" />; }
