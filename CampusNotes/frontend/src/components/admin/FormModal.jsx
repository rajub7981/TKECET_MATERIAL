import { useEffect, useState } from 'react';
import { parseError } from '../../services/api';
import Button from '../ui/Button';
import { CheckField, Field, SelectField, TextArea, TextField } from '../ui/Fields';
import Modal from '../ui/Modal';

/**
 * Config-driven form modal.
 * fields: array | (values) => array of {name,label,type,options,required,hint,half,onChange(v,values)=>patch,placeholder,accept}
 * onSubmit(values) must throw on failure (errors are mapped onto fields) and close the modal itself on success.
 */
export default function FormModal({ open, title, fields, initial, onSubmit, onClose, submitLabel = 'Save', wide = false }) {
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Reset only when the modal opens; `initial` is read at that moment.
  useEffect(() => {
    if (open) { setValues(initial || {}); setErrors({}); setFormError(''); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const list = (typeof fields === 'function' ? fields(values) : fields) || [];

  const set = (name, v) => setValues((s) => {
    const next = { ...s, [name]: v };
    const f = list.find((x) => x.name === name);
    return f?.onChange ? { ...next, ...f.onChange(v, next) } : next;
  });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErrors({}); setFormError('');
    try { await onSubmit(values); } catch (err) {
      const { message, fields: fe } = parseError(err);
      setErrors(fe); setFormError(Object.keys(fe).length ? '' : message);
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} title={title} onClose={onClose} wide={wide}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="admin-form" loading={busy}>{submitLabel}</Button></>}>
      <form id="admin-form" onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        {formError && <div role="alert" className="sm:col-span-2 rounded bg-light-error-container text-light-on-error-container px-3 py-2 font-body text-body-md">{formError}</div>}
        {list.map((f) => {
          const span = f.half ? '' : 'sm:col-span-2';
          const err = errors[f.name] || (f.name === 'unit' ? errors.non_field_errors : undefined);
          const common = { label: f.label, error: err, hint: f.hint, required: f.required, className: span };
          const val = values[f.name];
          if (f.type === 'textarea') return <TextArea key={f.name} {...common} rows={f.rows || 3} value={val ?? ''} onChange={(e) => set(f.name, e.target.value)} />;
          if (f.type === 'select') {
            const options = typeof f.options === 'function' ? f.options(values) : f.options;
            return <SelectField key={f.name} {...common} placeholder={f.placeholder} options={options || []} value={val ?? ''} onChange={(e) => set(f.name, e.target.value)} />;
          }
          if (f.type === 'checkbox') return <div key={f.name} className={span}><CheckField label={f.label} checked={!!val} onChange={(e) => set(f.name, e.target.checked)} />{err && <p className="font-body text-body-sm text-light-error">{err}</p>}</div>;
          if (f.type === 'file') {
            return (
              <Field key={f.name} {...common}>
                <input type="file" accept={f.accept || 'application/pdf,.pdf'} onChange={(e) => set(f.name, e.target.files?.[0] || null)}
                  className="block w-full font-body text-body-md text-light-on-surface file:mr-3 file:rounded file:border-0 file:bg-primary-tint file:text-light-primary file:px-3 file:py-2 file:font-label" />
              </Field>
            );
          }
          return <TextField key={f.name} {...common} type={f.type || 'text'} placeholder={f.placeholder} min={f.min} max={f.max}
            autoComplete={f.type === 'password' ? 'new-password' : undefined} value={val ?? ''} onChange={(e) => set(f.name, e.target.value)} />;
        })}
      </form>
    </Modal>
  );
}
