import AppShell from './AppShell';

const GROUPS = [
  { label: 'Workspace', items: [
    { to: '/student', icon: 'dashboard', label: 'Dashboard', end: true },
    { to: '/student/branches', icon: 'school', label: 'Browse Subjects' },
    { to: '/student/upload', icon: 'upload_file', label: 'Upload Notes' },
    { to: '/student/materials', icon: 'menu_book', label: 'Study Materials' },
    { to: '/student/papers', icon: 'quiz', label: 'Question Papers' },
    { to: '/student/bookmarks', icon: 'bookmark', label: 'Bookmarks' },
    { to: '/student/recent', icon: 'history', label: 'Recent Notes' },
    { to: '/student/assistant', icon: 'smart_toy', label: 'AI Study Assistant' },
  ] },
  { label: 'Account', items: [
    { to: '/student/notifications', icon: 'notifications', label: 'Notifications' },
    { to: '/student/profile', icon: 'person', label: 'My Profile' },
  ] },
];

export default function StudentLayout() { return <AppShell groups={GROUPS} role="student" />; }
