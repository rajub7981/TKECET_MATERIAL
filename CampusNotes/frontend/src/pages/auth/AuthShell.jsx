import { Link } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import { useTheme } from '../../context/ThemeContext';
import { COLLEGE_NAME } from '../../components/Sidebar';

const FEATURES = [
  ['menu_book', 'Unit-wise PDF notes for every subject'],
  ['school', 'All branches, years and semesters in one place'],
  ['smart_toy', 'AI study assistant grounded in your notes'],
];

/** Split layout built with the same design tokens as the Stitch screens. */
export default function AuthShell({ title, subtitle, children, footer, badge }) {
  const { dark, toggle } = useTheme();
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <aside className="lg:w-[44%] bg-light-surface-container-low border-b lg:border-b-0 lg:border-r border-light-outline-variant p-gutter-lg lg:p-section flex flex-col justify-between gap-gutter-xl">
        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-primary text-light-on-primary"><Icon name="auto_stories" className="text-[22px]" /></span>
          <div className="flex flex-col">
            <span className="font-headline text-headline-md text-light-on-surface leading-tight">CampusNotes</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">{COLLEGE_NAME}</span>
          </div>
        </div>
        <div className="hidden lg:flex flex-col gap-gutter-lg">
          <h2 className="font-display text-display-lg text-light-on-surface text-balance">Every note. Every semester. One place.</h2>
          <ul className="flex flex-col gap-gutter-md">
            {FEATURES.map(([icon, text]) => (
              <li key={text} className="flex items-center gap-gutter-md font-body text-body-lg text-light-on-surface-variant">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-primary-tint text-light-primary"><Icon name={icon} className="text-[20px]" /></span>{text}
              </li>
            ))}
          </ul>
        </div>
        <p className="hidden lg:block font-body text-body-sm text-light-outline">Study materials are managed by the college administration.</p>
      </aside>

      <main className="flex-1 flex items-center justify-center p-gutter-lg relative">
        <button type="button" onClick={toggle} aria-label="Toggle theme" className="absolute top-4 right-4 inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-light-surface-container">
          <Icon name={dark ? 'light_mode' : 'dark_mode'} className="text-[20px]" />
        </button>
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            {badge && <span className="self-start inline-flex items-center px-2.5 py-1 rounded-full bg-secondary-tint text-light-secondary font-label text-label-sm mb-1">{badge}</span>}
            <h1 className="font-headline text-headline-lg text-light-on-surface">{title}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">{subtitle}</p>
          </div>
          {children}
          {footer && <p className="font-body text-body-md text-light-on-surface-variant text-center">{footer}</p>}
        </div>
      </main>
    </div>
  );
}

export { Link };
