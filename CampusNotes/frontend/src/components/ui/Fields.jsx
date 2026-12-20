const base = 'w-full rounded border bg-light-surface text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary disabled:opacity-60 disabled:bg-light-surface-container-low';

export function Field({ label, error, hint, children, required, className = '' }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      {label && <span className="font-label text-label-md text-light-on-surface">{label}{required && <span className="text-light-error"> *</span>}</span>}
      {children}
      {hint && !error && <span className="font-body text-body-sm text-light-on-surface-variant">{hint}</span>}
      {error && <span role="alert" className="font-body text-body-sm text-light-error">{error}</span>}
    </label>
  );
}

export function TextField({ label, error, hint, required, className = '', inputClassName = '', ...rest }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      <input className={`${base} ${error ? 'border-light-error' : 'border-light-outline-variant'} ${inputClassName}`} {...rest} />
    </Field>
  );
}

export function TextArea({ label, error, hint, required, className = '', rows = 3, ...rest }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      <textarea rows={rows} className={`${base} ${error ? 'border-light-error' : 'border-light-outline-variant'}`} {...rest} />
    </Field>
  );
}

export function SelectField({ label, error, hint, required, className = '', placeholder = 'Select…', options = [], value, ...rest }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      <select value={value ?? ''} className={`${base} ${error ? 'border-light-error' : 'border-light-outline-variant'}`} {...rest}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

export function CheckField({ label, className = '', ...rest }) {
  return (
    <label className={`inline-flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface cursor-pointer ${className}`}>
      <input type="checkbox" className="rounded border-light-outline text-light-primary focus:ring-light-primary" {...rest} />
      {label}
    </label>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <span className="material-symbols-outlined text-[18px] absolute left-3 top-1/2 -translate-y-1/2 text-light-outline pointer-events-none">search</span>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className={`${base} border-light-outline-variant pl-10`} />
    </div>
  );
}
