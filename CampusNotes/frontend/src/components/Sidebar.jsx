import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './ui/Icon';

export const COLLEGE_NAME = 'Vanguard Engineering'; // as shown in the Stitch design

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';
}

function subtitle(user) {
  if (user.role === 'student' && user.student) return `${user.student.branch_code} · Year ${user.student.year_number}`;
  if (user.role === 'lecturer') return user.lecturer?.department_code ? `${user.lecturer.department_code} · Faculty` : 'Faculty';
  return 'Administrator';
}

/** Sidebar recreated from the Stitch design: brand block, labelled nav groups, user chip + sign-out. */
export default function Sidebar({ groups, open, onClose }) {
  const { user, logout } = useAuth();
  return (
    <>
      <div hidden={!open} onClick={onClose} className="fixed inset-0 bg-light-scrim/30 z-40 lg:hidden" />
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 bg-light-surface-container-low border-r border-light-outline-variant min-h-screen flex flex-col justify-between p-gutter-md ${open ? '' : '-translate-x-full'} lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:self-start transition-transform duration-surface-enter ease-surface-enter`}
      >
        <div className="flex flex-col gap-gutter-lg overflow-y-auto">
          <div className="flex items-center justify-between gap-gutter-sm px-2 pt-1">
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary shrink-0">
                <Icon name="auto_stories" className="text-[18px]" />
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-headline-sm text-light-on-surface leading-tight">CampusNotes</span>
                <span className="font-body text-body-sm text-light-on-surface-variant">{COLLEGE_NAME}</span>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Close navigation menu" className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container">
              <Icon name="close" className="text-[20px]" />
            </button>
          </div>

          <nav aria-label="Primary" className="flex flex-col gap-gutter-xs">
            {groups.map((g, gi) => (
              <div key={g.label} className="flex flex-col gap-gutter-xs">
                <span className={`px-2 pb-1 ${gi ? 'pt-4' : ''} font-label text-label-sm text-light-outline uppercase tracking-wider`}>{g.label}</span>
                {g.items.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.end} onClick={onClose}
                    className={({ isActive }) => `flex items-center gap-gutter-sm px-3 py-2 rounded transition-colors duration-state-change ${
                      isActive ? 'bg-primary-tint text-light-primary font-label text-label-lg' : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface font-body text-body-md'}`}>
                    {({ isActive }) => (<><Icon name={item.icon} fill={isActive} className="text-[18px]" /><span>{item.label}</span></>)}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-secondary-tint text-light-secondary font-label text-label-md shrink-0">{initials(user.full_name)}</span>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-md text-light-on-surface truncate">{user.full_name}</span>
              <span className="font-body text-body-sm text-light-on-surface-variant truncate">{subtitle(user)}</span>
            </div>
          </div>
          <button type="button" onClick={logout} aria-label="Sign out" title="Sign out" className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface">
            <Icon name="logout" className="text-[18px]" />
          </button>
        </div>
      </aside>
    </>
  );
}
