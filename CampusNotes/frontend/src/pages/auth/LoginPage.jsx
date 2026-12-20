import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import { TextField } from '../../components/ui/Fields';
import { HOME, useAuth } from '../../context/AuthContext';
import { parseError } from '../../services/api';
import AuthShell from './AuthShell';

const TABS = [['student', 'Student', 'school'], ['lecturer', 'Lecturer', 'co_present']];

export default function LoginPage({ portal: fixedPortal }) {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const isAdmin = fixedPortal === 'admin';
  const [portal, setPortal] = useState(isAdmin ? 'admin' : 'student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={HOME[user.role]} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const u = await login(identifier.trim(), password, portal);
      nav(HOME[u.role], { replace: true });
    } catch (err) {
      setError(parseError(err, 'Sign in failed.').message);
    } finally { setBusy(false); }
  };

  const label = portal === 'student' ? 'Student ID / Hall Ticket / Email' : portal === 'lecturer' ? 'Employee ID / Email' : 'Admin username / Email';

  return (
    <AuthShell
      badge={isAdmin ? 'Admin portal' : undefined}
      title={isAdmin ? 'Admin sign in' : 'Welcome back'}
      subtitle={isAdmin ? 'Restricted area. Authorised administrators only.' : 'Sign in to browse your semester notes.'}
      footer={isAdmin ? <Link to="/login" className="text-light-primary font-label hover:underline">← Student & lecturer sign in</Link> : (
        <>New student? <Link to="/register" className="text-light-primary font-label hover:underline">Create an account</Link></>
      )}
    >
      {!isAdmin && (
        <div role="tablist" className="grid grid-cols-2 gap-1 p-1 rounded bg-light-surface-container">
          {TABS.map(([key, text]) => (
            <button key={key} role="tab" aria-selected={portal === key} type="button" onClick={() => { setPortal(key); setIdentifier(''); setPassword(''); setError(''); }}
              className={`py-2 rounded font-label text-label-lg transition-colors duration-state-change ${portal === key ? 'bg-light-surface text-light-primary shadow-sm' : 'text-light-on-surface-variant hover:text-light-on-surface'}`}>{text}</button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="flex flex-col gap-gutter-md" noValidate>
        {error && <div role="alert" className="px-gutter-md py-3 rounded-md bg-light-error-container text-light-on-error-container font-body text-body-md">{error}</div>}
        <TextField label={label} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required autoFocus />
        <div className="relative">
          <TextField label="Password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-[34px] text-light-outline hover:text-light-on-surface">
            <span className="material-symbols-outlined text-[20px]">{show ? 'visibility_off' : 'visibility'}</span>
          </button>
        </div>
        <Button type="submit" loading={busy} disabled={!identifier || !password} className="w-full">Sign in</Button>
      </form>
    </AuthShell>
  );
}
