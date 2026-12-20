import Icon from './Icon';

export default function StatCard({ icon, label, value, tone = 'primary', to, hint }) {
  const tones = { primary: 'bg-primary-tint text-light-primary', secondary: 'bg-secondary-tint text-light-secondary', success: 'bg-success-tint text-success', warning: 'bg-warning-tint text-warning' };
  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex items-center gap-gutter-md">
      <span className={`inline-flex items-center justify-center w-11 h-11 rounded ${tones[tone]}`}><Icon name={icon} className="text-[22px]" /></span>
      <div className="flex flex-col min-w-0">
        <span className="font-headline text-headline-md text-light-on-surface tabular-nums leading-tight">{value ?? '–'}</span>
        <span className="font-body text-body-sm text-light-on-surface-variant truncate">{label}</span>
        {hint && <span className="font-body text-body-sm text-light-outline">{hint}</span>}
      </div>
    </div>
  );
}
