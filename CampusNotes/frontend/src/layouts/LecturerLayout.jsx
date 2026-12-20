import AppShell from './AppShell';

const GROUPS = [
  { label: 'Faculty', items: [
    { to: '/lecturer', icon: 'dashboard', label: 'Dashboard', end: true },
    { to: '/lecturer/subjects', icon: 'menu_book', label: 'My Subjects' },
    { to: '/lecturer/upload', icon: 'upload_file', label: 'Upload Notes' },
    { to: '/lecturer/papers', icon: 'quiz', label: 'Question Papers' },
    { to: '/lecturer/assistant', icon: 'smart_toy', label: 'AI Study Assistant' },
  ] },
  { label: 'Account', items: [
    { to: '/lecturer/notifications', icon: 'notifications', label: 'Notifications' },
    { to: '/lecturer/profile', icon: 'person', label: 'My Profile' },
  ] },
];

export default function LecturerLayout() { return <AppShell groups={GROUPS} role="lecturer" />; }
