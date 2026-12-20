import { useState } from 'react';
import Page from '../../components/Page';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { TextField } from '../../components/ui/Fields';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { parseError } from '../../services/api';
import { authApi } from '../../services/endpoints';
import { fmtDate, yearLabel } from '../../utils/format';

function Row({ label, value }) {
  return <div className="flex justify-between gap-gutter-md py-2 border-b border-light-outline-variant last:border-0"><dt className="font-body text-body-md text-light-on-surface-variant">{label}</dt><dd className="font-label text-label-lg text-light-on-surface text-right">{value || '–'}</dd></div>;
}

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [p, setP] = useState({ first_name: user.first_name, last_name: user.last_name, phone: user.phone || '' });
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault(); setBusy('p'); setErrs({});
    try { setUser(await authApi.updateMe(p)); toast.success('Profile updated'); } catch (err) { const r = parseError(err); setErrs(r.fields); toast.error(r.message); } finally { setBusy(''); }
  };
  const savePw = async (e) => {
    e.preventDefault(); setErrs({});
    if (pw.new_password !== pw.confirm) { setErrs({ confirm: 'Passwords do not match.' }); return; }
    setBusy('w');
    try { await authApi.changePassword({ current_password: pw.current_password, new_password: pw.new_password }); toast.success('Password changed'); setPw({ current_password: '', new_password: '', confirm: '' }); }
    catch (err) { const r = parseError(err); setErrs(r.fields); toast.error(r.message); } finally { setBusy(''); }
  };
  const s = user.student; const l = user.lecturer;

  return (
    <Page crumbs={[{ label: 'My Profile' }]} title="My profile" subtitle="Your account and academic details.">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <Card className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between"><h2 className="font-headline text-headline-sm text-light-on-surface">{user.full_name}</h2><Badge tone="secondary">{user.role}</Badge></div>
          <dl>
            <Row label="Email" value={user.email} />
            {s && <><Row label="Student ID" value={s.student_id} /><Row label="Branch" value={`${s.branch_code} — ${s.branch_name}`} /><Row label="Academic year" value={yearLabel(s.year_number)} /><Row label="Current semester" value={`Semester ${s.semester_number} (SEM ${s.overall_semester})`} /></>}
            {l && <><Row label="Employee ID" value={l.employee_id} /><Row label="Department" value={l.department_name} /><Row label="Designation" value={l.designation} /></>}
            <Row label="Member since" value={fmtDate(user.date_joined)} />
          </dl>
          <p className="font-body text-body-sm text-light-outline">Academic details are managed by the administration. Browsing other branches or semesters never changes them.</p>
        </Card>
        <div className="flex flex-col gap-gutter-lg">
          <Card as="form" onSubmit={saveProfile} className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Edit details</h2>
            <div className="grid grid-cols-2 gap-gutter-md">
              <TextField label="First name" value={p.first_name} onChange={(e) => setP({ ...p, first_name: e.target.value })} error={errs.first_name} />
              <TextField label="Last name" value={p.last_name} onChange={(e) => setP({ ...p, last_name: e.target.value })} error={errs.last_name} />
            </div>
            <TextField label="Phone" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} error={errs.phone} />
            <Button type="submit" loading={busy === 'p'} className="self-start">Save changes</Button>
          </Card>
          <Card as="form" onSubmit={savePw} className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Change password</h2>
            <TextField label="Current password" type="password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} error={errs.current_password} autoComplete="current-password" required />
            <TextField label="New password" type="password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} error={errs.new_password} autoComplete="new-password" required />
            <TextField label="Confirm new password" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={errs.confirm} autoComplete="new-password" required />
            <Button type="submit" loading={busy === 'w'} className="self-start">Update password</Button>
          </Card>
        </div>
      </div>
    </Page>
  );
}
