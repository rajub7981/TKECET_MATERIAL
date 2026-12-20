import ResourceManager from '../../components/admin/ResourceManager';
import StatusBadge from '../../components/admin/StatusBadge';
import { fmtDate } from '../../components/admin/format';
import api from '../../services/api';

export default function StudentsPage() {
  return (
    <ResourceManager
      label="Student Management" title="Students" subtitle="Create, update and deactivate student accounts."
      endpoint="/admin/students/" singular="student" createLabel="Add student" paginated searchable softDelete deleteLabel="Deactivate"
      searchPlaceholder="Search name, email, student ID…"
      extras={async () => {
        const [branches, years, semesters] = await Promise.all([api.get('/academics/branches/'), api.get('/academics/years/'), api.get('/academics/semesters/')]);
        return { branches: branches.data, years: years.data, semesters: semesters.data };
      }}
      initialValues={{ student_id: '', first_name: '', last_name: '', email: '', phone: '', password: '', branch: '', academic_year: '', semester: '', is_active: true }}
      filters={(ctx) => [
        { name: 'branch', label: 'All branches', options: (ctx.branches || []).map((b) => ({ value: b.id, label: b.code })) },
        { name: 'year', label: 'All years', options: (ctx.years || []).map((y) => ({ value: y.number, label: y.name })) },
        { name: 'is_active', label: 'Any status', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] },
      ]}
      toForm={(u) => ({ student_id: u.student?.student_id, first_name: u.first_name, last_name: u.last_name, email: u.email, phone: u.phone,
        password: '', branch: u.student?.branch, academic_year: u.student?.academic_year, semester: u.student?.semester, is_active: u.is_active })}
      toPayload={(v, isEdit) => { const p = { ...v }; if (isEdit && !p.password) delete p.password; return p; }}
      columns={[
        { key: 'name', header: 'Student', render: (u) => <div className="flex flex-col"><span className="font-label text-label-lg text-light-on-surface">{u.full_name}</span><span className="font-mono text-mono-md text-light-primary">{u.student?.student_id}</span></div> },
        { key: 'email', header: 'Email' },
        { key: 'acad', header: 'Branch · Year · Sem', render: (u) => (u.student ? `${u.student.branch_code} · Year ${u.student.year_number} · Sem ${u.student.semester_number}` : '–') },
        { key: 'last_login', header: 'Last login', render: (u) => fmtDate(u.last_login) },
        { key: 'is_active', header: 'Status', render: (u) => <StatusBadge active={u.is_active} /> },
      ]}
      fields={(v, ctx, isEdit) => [
        { name: 'student_id', label: 'Student ID / Hall Ticket', required: true, half: true },
        { name: 'phone', label: 'Phone', half: true },
        { name: 'first_name', label: 'First name', required: true, half: true },
        { name: 'last_name', label: 'Last name', half: true },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'password', label: isEdit ? 'New password' : 'Password', type: 'password', required: !isEdit, hint: isEdit ? 'Leave blank to keep the current password' : 'Minimum 8 characters' },
        { name: 'branch', label: 'Branch', type: 'select', required: true, half: true, options: (ctx.branches || []).filter((b) => b.is_active).map((b) => ({ value: b.id, label: `${b.code} – ${b.name}` })) },
        { name: 'academic_year', label: 'Academic year', type: 'select', required: true, half: true, onChange: () => ({ semester: '' }), options: (ctx.years || []).map((y) => ({ value: y.id, label: y.name })) },
        { name: 'semester', label: 'Semester', type: 'select', required: true, half: true,
          options: (ctx.semesters || []).filter((s) => String(s.year) === String(v.academic_year)).map((s) => ({ value: s.id, label: `Semester ${s.number}` })) },
        { name: 'is_active', label: 'Account active', type: 'checkbox', half: true },
      ]}
    />
  );
}
