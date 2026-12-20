import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import { SelectField, TextField } from '../../components/ui/Fields';
import { Skeleton } from '../../components/ui/Skeleton';
import { HOME, useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { parseError } from '../../services/api';
import { authApi } from '../../services/endpoints';
import AuthShell from './AuthShell';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const opts = useFetch(() => authApi.registerOptions(), []);
  const [f, setF] = useState({ student_id: '', first_name: '', last_name: '', email: '', branch: '', academic_year: '', semester: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value, ...(k === 'academic_year' ? { semester: '' } : {}) }));

  const semesters = useMemo(() => (opts.data?.semesters || []).filter((s) => String(s.year) === String(f.academic_year)), [opts.data, f.academic_year]);
  if (user) return <Navigate to={HOME[user.role]} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setErrors({});
    if (f.password !== f.confirm) { setErrors({ confirm: 'Passwords do not match.' }); return; }
    setBusy(true);
    try {
      const { confirm, ...body } = f; // eslint-disable-line no-unused-vars
      const u = await register(body);
      nav(HOME[u.role], { replace: true });
    } catch (err) {
      const p = parseError(err); setError(p.message); setErrors(p.fields);
    } finally { setBusy(false); }
  };

  const d = opts.data;
  return (
    <AuthShell title="Create your account" subtitle="Register with your college Student ID / Hall Ticket number."
      footer={<>Already registered? <Link to="/login" className="text-light-primary font-label hover:underline">Sign in</Link></>}>
      {opts.loading ? <div className="flex flex-col gap-gutter-md">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        : opts.error ? <div role="alert" className="px-gutter-md py-3 rounded-md bg-light-error-container text-light-on-error-container">{opts.error}</div>
        : !d.registration_open ? <div className="px-gutter-md py-3 rounded-md bg-warning-tint text-warning">Self registration is closed. Please contact the administrator for an account.</div>
        : (
          <form onSubmit={submit} className="flex flex-col gap-gutter-md" noValidate>
            {error && <div role="alert" className="px-gutter-md py-3 rounded-md bg-light-error-container text-light-on-error-container font-body text-body-md">{error}</div>}
            <TextField label="Student ID / Hall Ticket No." value={f.student_id} onChange={set('student_id')} error={errors.student_id} required />
            <div className="grid grid-cols-2 gap-gutter-md">
              <TextField label="First name" value={f.first_name} onChange={set('first_name')} error={errors.first_name} required />
              <TextField label="Last name" value={f.last_name} onChange={set('last_name')} error={errors.last_name} />
            </div>
            <TextField label="Email" type="email" value={f.email} onChange={set('email')} error={errors.email} required />
            <SelectField label="Branch" value={f.branch} onChange={set('branch')} error={errors.branch} required options={d.branches.map((b) => ({ value: b.id, label: `${b.code} — ${b.name}` }))} />
            <div className="grid grid-cols-2 gap-gutter-md">
              <SelectField label="Year" value={f.academic_year} onChange={set('academic_year')} error={errors.academic_year} required options={d.years.map((y) => ({ value: y.id, label: y.name }))} />
              <SelectField label="Semester" value={f.semester} onChange={set('semester')} error={errors.semester} required disabled={!f.academic_year} options={semesters.map((s) => ({ value: s.id, label: `Semester ${s.number}` }))} />
            </div>
            <TextField label="Password" type="password" value={f.password} onChange={set('password')} error={errors.password} hint="At least 8 characters, not too common." autoComplete="new-password" required />
            <TextField label="Confirm password" type="password" value={f.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" required />
            <Button type="submit" loading={busy} className="w-full">Create account</Button>
          </form>
        )}
    </AuthShell>
  );
}
