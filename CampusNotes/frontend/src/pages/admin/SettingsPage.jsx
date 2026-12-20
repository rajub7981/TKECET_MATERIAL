import { useState } from 'react';
import { crumbs } from '../../components/admin/format';
import Page, { Section } from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { TextField } from '../../components/ui/Fields';
import { ErrorState } from '../../components/ui/States';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import api, { parseError } from '../../services/api';

function ProfileForm() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [v, setV] = useState({ first_name: user.first_name, last_name: user.last_name, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    try { await api.patch('/auth/me/', v); await refreshUser(); toast.success('Profile updated.'); } catch (err) { const p = parseError(err); setErrors(p.fields); if (!Object.keys(p.fields).length) toast.error(p.message); } finally { setBusy(false); }
  };
  return (
    <Card as="form" onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md !p-gutter-lg">
      <TextField label="First name" required value={v.first_name} error={errors.first_name} onChange={(e) => setV({ ...v, first_name: e.target.value })} />
      <TextField label="Last name" value={v.last_name} error={errors.last_name} onChange={(e) => setV({ ...v, last_name: e.target.value })} />
      <TextField label="Email" value={user.email} disabled hint="Contact another administrator to change this" />
      <TextField label="Phone" value={v.phone} error={errors.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
      <div className="sm:col-span-2 flex justify-end"><Button type="submit" loading={busy}>Save profile</Button></div>
    </Card>
  );
}

function PasswordForm() {
  const toast = useToast();
  const empty = { current_password: '', new_password: '', confirm: '' };
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErrors({});
    if (v.new_password !== v.confirm) { setErrors({ confirm: 'Passwords do not match.' }); return; }
    setBusy(true);
    try { await api.post('/auth/change-password/', { current_password: v.current_password, new_password: v.new_password }); toast.success('Password changed.'); setV(empty); } catch (err) { const p = parseError(err); setErrors(p.fields); if (!Object.keys(p.fields).length) toast.error(p.message); } finally { setBusy(false); }
  };
  return (
    <Card as="form" onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md !p-gutter-lg">
      <TextField label="Current password" type="password" autoComplete="current-password" required value={v.current_password} error={errors.current_password} onChange={(e) => setV({ ...v, current_password: e.target.value })} />
      <TextField label="New password" type="password" autoComplete="new-password" required value={v.new_password} error={errors.new_password} onChange={(e) => setV({ ...v, new_password: e.target.value })} />
      <TextField label="Confirm new password" type="password" autoComplete="new-password" required value={v.confirm} error={errors.confirm} onChange={(e) => setV({ ...v, confirm: e.target.value })} />
      <div className="sm:col-span-3 flex justify-end"><Button type="submit" loading={busy}>Change password</Button></div>
    </Card>
  );
}

export default function SettingsPage() {
  const sys = useFetch(() => api.get('/admin/system/').then((r) => r.data), []);
  const rows = sys.data && [
    ['Maximum upload size', `${sys.data.max_upload_mb} MB per PDF`],
    ['Student self-registration', <Badge key="r" tone={sys.data.registration_open ? 'success' : 'neutral'}>{sys.data.registration_open ? 'Open' : 'Closed'}</Badge>],
    ['Database engine', sys.data.database_engine],
    ['AI study assistant', <Badge key="a" tone={sys.data.ai_enabled ? 'success' : 'warning'}>{sys.data.ai_enabled ? `Enabled (${sys.data.ai_provider})` : 'Not configured – excerpts only'}</Badge>],
    ['Session length (access token)', `${sys.data.access_token_minutes} minutes`],
  ];
  return (
    <Page crumbs={crumbs('Settings')} title="Settings" subtitle="Your account and read-only platform configuration.">
      <Section title="My profile"><ProfileForm /></Section>
      <Section title="Change password"><PasswordForm /></Section>
      <Section title="System information">
        {sys.loading && !sys.data ? <Skeleton className="h-40 rounded-md" /> : sys.error ? <ErrorState message={sys.error} onRetry={sys.reload} /> : (
          <>
            <dl className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-md bg-light-surface-container-lowest">
              {rows.map(([k, val]) => <div key={k} className="flex flex-wrap items-center justify-between gap-gutter-md px-gutter-md py-3"><dt className="font-body text-body-md text-light-on-surface-variant">{k}</dt><dd className="font-label text-label-lg text-light-on-surface">{val}</dd></div>)}
            </dl>
            <p className="font-body text-body-sm text-light-on-surface-variant">These values are set in the server's <code className="font-mono">.env</code> file and require a restart to change.</p>
          </>
        )}
      </Section>
    </Page>
  );
}
