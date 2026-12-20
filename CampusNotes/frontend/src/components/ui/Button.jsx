import Icon from './Icon';

const VARIANTS = {
  primary: 'bg-light-primary text-light-on-primary hover:bg-light-primary-container border border-transparent',
  secondary: 'bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container',
  danger: 'bg-light-error text-light-on-error border border-transparent hover:opacity-90',
  ghost: 'bg-transparent text-light-on-surface-variant border border-transparent hover:bg-light-surface-container',
  tint: 'bg-primary-tint text-light-primary border border-transparent hover:bg-primary-tint/70',
};
const SIZES = { md: 'px-gutter-md py-2 text-label-lg', sm: 'px-3 py-1.5 text-label-md', icon: 'w-9 h-9' };

export default function Button({ variant = 'primary', size = 'md', icon, loading, children, className = '', as: Tag = 'button', ...rest }) {
  const cls = `inline-flex items-center justify-center gap-gutter-sm rounded font-label transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  const props = Tag === 'button' ? { type: 'button', disabled: loading || rest.disabled, ...rest } : rest;
  return (
    <Tag className={cls} {...props}>
      {loading ? <Icon name="progress_activity" className="text-[18px] animate-spin" /> : icon ? <Icon name={icon} className="text-[18px]" /> : null}
      {children}
    </Tag>
  );
}
