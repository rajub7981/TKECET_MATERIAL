const TONES = {
  primary: 'bg-primary-tint text-light-primary',
  secondary: 'bg-secondary-tint text-light-secondary',
  success: 'bg-success-tint text-success',
  warning: 'bg-warning-tint text-warning',
  neutral: 'bg-light-surface-container text-light-on-surface-variant',
  solid: 'bg-light-primary text-light-on-primary',
  error: 'bg-light-error-container text-light-on-error-container',
};
export default function Badge({ tone = 'primary', children, className = '' }) {
  return <span className={`inline-flex items-center px-2.5 py-1 rounded-full font-label text-label-sm whitespace-nowrap ${TONES[tone]} ${className}`}>{children}</span>;
}
