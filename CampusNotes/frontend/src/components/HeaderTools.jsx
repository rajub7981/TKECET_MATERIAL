import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, HOME } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { notificationApi } from '../services/endpoints';
import Icon from './ui/Icon';

export default function HeaderTools() {
  const { user } = useAuth();
  const { dark, toggle } = useTheme();
  const nav = useNavigate();
  const loc = useLocation();
  const [q, setQ] = useState('');
  const [unread, setUnread] = useState(0);
  const base = HOME[user.role];
  const browsing = user.role !== 'admin';

  useEffect(() => {
    if (!browsing) return;
    notificationApi.unread().then((d) => setUnread(d.unread)).catch(() => {});
  }, [browsing, loc.pathname]);

  const submit = (e) => { e.preventDefault(); if (q.trim().length >= 2) nav(`${base}/search?q=${encodeURIComponent(q.trim())}`); };

  return (
    <div className="flex items-center gap-gutter-sm">
      {browsing && (
        <form onSubmit={submit} role="search" className="relative hidden md:block">
          <span className="material-symbols-outlined text-[18px] absolute left-3 top-1/2 -translate-y-1/2 text-light-outline pointer-events-none">search</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search subjects, units, notes…" aria-label="Search"
            className="w-64 rounded-full border border-light-outline-variant bg-light-surface-container-low pl-10 py-1.5 font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary" />
        </form>
      )}
      {browsing && (
        <Link to={`${base}/notifications`} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
          className="relative inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-light-surface-container">
          <Icon name="notifications" className="text-[20px]" />
          {unread > 0 && <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-light-error text-light-on-error font-label text-[10px] leading-4 text-center">{unread > 9 ? '9+' : unread}</span>}
        </Link>
      )}
      <button type="button" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-light-surface-container">
        <Icon name={dark ? 'light_mode' : 'dark_mode'} className="text-[20px]" />
      </button>
    </div>
  );
}
