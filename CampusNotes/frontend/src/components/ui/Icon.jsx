export default function Icon({ name, fill = false, className = '', ...rest }) {
  return <span className={`material-symbols-outlined ${fill ? 'fill' : ''} ${className}`} aria-hidden="true" {...rest}>{name}</span>;
}
