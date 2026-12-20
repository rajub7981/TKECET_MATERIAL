import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { ShellContext } from './ShellContext';

export default function AppShell({ groups, role }) {
  const [open, setOpen] = useState(false);
  return (
    <ShellContext.Provider value={{ openMenu: () => setOpen(true), role }}>
      <div className="min-h-screen flex flex-col lg:flex-row">
        <Sidebar groups={groups} open={open} onClose={() => setOpen(false)} />
        <div className="flex-1 flex flex-col min-w-0 bg-light-surface"><Outlet /></div>
      </div>
    </ShellContext.Provider>
  );
}
