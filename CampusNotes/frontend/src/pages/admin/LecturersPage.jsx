import { useState } from 'react';
import ResourceManager from '../../components/admin/ResourceManager';
import StatusBadge from '../../components/admin/StatusBadge';
import { fmtDate } from '../../components/admin/format';
import Button from '../../components/ui/Button';
import { SelectField } from '../../components/ui/Fields';
import Modal from '../../components/ui/Modal';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { RowSkeletons } from '../../components/ui/Skeleton';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import api, { parseError } from '../../services/api';

const subjectLabel = (s) => `${s.code} · ${s.name} (${s.branch_code} Y${s.year_number} S${s.semester_number})`;

function AssignModal({ lecturer, onClose }) {
  const toast = useToast();
  const [branch, setBranch] = useState('');
  const [subject, setSubject] = useState('');
  const [busy, setBusy] = useState(false);
  const profileId = lecturer?.lecturer?.id;
  const state = useFetch(async () => {
    const [assigned, subjects, branches] = await Promise.all([
      api.get('/admin/assignments/', { params: { lecturer: profileId } }), api.get('/academics/subjects/'), api.get('/academics/branches/'),
    ]);
    return { assigned: assigned.data, subjects: subjects.data, branches: branches.data };
  }, [profileId], { enabled: !!profileId });
  const d = state.data;
  const assignedIds = new Set((d?.assigned || []).map((a) => a.subject));
  const options = (d?.subjects || []).filter((s) => !assignedIds.has(s.id) && (!branch || String(s.branch) === branch)).map((s) => ({ value: s.id, label: subjectLabel(s) }));

  const add = async () => {
    setBusy(true);
    try { await api.post('/admin/assignments/', { lecturer: profileId, subject }); toast.success('Subject assigned.'); setSubject(''); state.reload(); } catch (e) { toast.error(parseError(e).message); } finally { setBusy(false); }
  };
  const remove = async (a) => {
    try { await api.delete(`/admin/assignments/${a.id}/`); toast.success('Assignment removed.'); state.reload(); } catch (e) { toast.error(parseError(e).message); }
  };

  return (
    <Modal open={!!lecturer} wide title={`Assign subjects – ${lecturer?.full_name || ''}`} onClose={onClose} footer={<Button variant="secondary" onClick={onClose}>Done</Button>}>
      {state.loading && !d ? <RowSkeletons count={3} /> : state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : !d ? null : (
        <div className="flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 sm:grid-cols-[10rem_1fr_auto] gap-gutter-sm items-end">
            <SelectField label="Branch" placeholder="All branches" options={d.branches.map((b) => ({ value: b.id, label: b.code }))} value={branch} onChange={(e) => { setBranch(e.target.value); setSubject(''); }} />
            <SelectField label="Subject" placeholder="Select subject" options={options} value={subject} onChange={(e) => setSubject(e.target.value)} />
            <Button icon="add" disabled={!subject} loading={busy} onClick={add}>Assign</Button>
          </div>
          {d.assigned.length === 0 ? <EmptyState icon="menu_book" title="No subjects assigned">Lecturers can only open notes of the subjects assigned to them.</EmptyState> : (
            <ul className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-md">
              {d.assigned.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-gutter-md px-gutter-md py-2">
                  <div className="flex flex-col"><span className="font-label text-label-lg">{a.subject_name}</span><span className="font-body text-body-sm text-light-on-surface-variant">{a.subject_code} · {a.branch_code} · Year {a.year_number} · Sem {a.semester_number}</span></div>
                  <Button variant="ghost" size="sm" icon="close" className="!text-light-error" onClick={() => remove(a)}>Remove</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}

export default function LecturersPage() {
  const [assigning, setAssigning] = useState(null);
  return (
    <>
      <ResourceManager
        label="Lecturer Management" title="Lecturers" subtitle="Create lecturer accounts and assign the subjects they can access."
        endpoint="/admin/lecturers/" singular="lecturer" createLabel="Add lecturer" paginated searchable softDelete deleteLabel="Deactivate"
        searchPlaceholder="Search name, email, employee ID…"
        extras={async () => ({ branches: (await api.get('/academics/branches/')).data })}
        initialValues={{ employee_id: '', first_name: '', last_name: '', email: '', phone: '', password: '', department: '', designation: '', is_active: true }}
        filters={(ctx) => [
          { name: 'branch', label: 'All departments', options: (ctx.branches || []).map((b) => ({ value: b.id, label: b.code })) },
          { name: 'is_active', label: 'Any status', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] },
        ]}
        toForm={(u) => ({ employee_id: u.lecturer?.employee_id, first_name: u.first_name, last_name: u.last_name, email: u.email, phone: u.phone, password: '',
          department: u.lecturer?.department ?? '', designation: u.lecturer?.designation || '', is_active: u.is_active })}
        toPayload={(v, isEdit) => { const p = { ...v, department: v.department || null }; if (isEdit && !p.password) delete p.password; return p; }}
        rowActions={(row) => <Button variant="ghost" size="sm" icon="assignment_ind" onClick={() => setAssigning(row)}>Subjects</Button>}
        columns={[
          { key: 'name', header: 'Lecturer', render: (u) => <div className="flex flex-col"><span className="font-label text-label-lg text-light-on-surface">{u.full_name}</span><span className="font-mono text-mono-md text-light-primary">{u.lecturer?.employee_id}</span></div> },
          { key: 'email', header: 'Email' },
          { key: 'dept', header: 'Department', render: (u) => u.lecturer?.department_code || '–' },
          { key: 'desig', header: 'Designation', render: (u) => u.lecturer?.designation || '–' },
          { key: 'last_login', header: 'Last login', render: (u) => fmtDate(u.last_login) },
          { key: 'is_active', header: 'Status', render: (u) => <StatusBadge active={u.is_active} /> },
        ]}
        fields={(_v, ctx, isEdit) => [
          { name: 'employee_id', label: 'Employee ID', required: true, half: true },
          { name: 'phone', label: 'Phone', half: true },
          { name: 'first_name', label: 'First name', required: true, half: true },
          { name: 'last_name', label: 'Last name', half: true },
          { name: 'email', label: 'Email', type: 'email', required: true },
          { name: 'password', label: isEdit ? 'New password' : 'Password', type: 'password', required: !isEdit, hint: isEdit ? 'Leave blank to keep the current password' : 'Minimum 8 characters' },
          { name: 'department', label: 'Department', type: 'select', half: true, placeholder: 'None', options: (ctx.branches || []).map((b) => ({ value: b.id, label: b.code })) },
          { name: 'designation', label: 'Designation', half: true },
          { name: 'is_active', label: 'Account active', type: 'checkbox' },
        ]}
      />
      <AssignModal lecturer={assigning} onClose={() => setAssigning(null)} />
    </>
  );
}
