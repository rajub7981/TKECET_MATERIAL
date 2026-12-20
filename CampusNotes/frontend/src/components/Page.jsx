import { Link } from 'react-router-dom';
import { useShell } from '../layouts/ShellContext';
import HeaderTools from './HeaderTools';
import Icon from './ui/Icon';

/** Breadcrumb bar exactly like the design: body-sm links, mono primary code, label-md current page. */
export function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-gutter-sm min-w-0">
      {items.map((c, i) => {
        const last = i === items.length - 1;
        return (
          <span key={`${c.label}-${i}`} className="flex items-center gap-gutter-sm min-w-0">
            {i > 0 && <span className="text-light-outline-variant">/</span>}
            {last ? (
              <span aria-current="page" className={`${c.mono ? 'font-mono text-mono-md text-light-primary' : 'font-label text-label-md text-light-on-surface'} truncate`}>{c.label}</span>
            ) : c.to ? (
              <Link to={c.to} className={`${c.mono ? 'font-mono text-mono-md text-light-primary' : 'font-body text-body-sm text-light-on-surface-variant hover:text-light-primary'}`}>{c.label}</Link>
            ) : (
              <span className={c.mono ? 'font-mono text-mono-md text-light-primary' : 'font-body text-body-sm text-light-on-surface-variant'}>{c.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function TopBar({ crumbs, badge }) {
  const { openMenu } = useShell();
  return (
    <>
      <header className="lg:hidden flex items-center justify-between px-gutter-md py-3 bg-light-surface-container-low border-b border-light-outline-variant sticky top-0 z-30">
        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary"><Icon name="auto_stories" className="text-[18px]" /></span>
          <span className="font-headline text-headline-sm text-light-on-surface">CampusNotes</span>
        </div>
        <div className="flex items-center gap-1">
          <HeaderTools />
          <button type="button" onClick={openMenu} aria-label="Open navigation menu" className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-light-surface-container"><Icon name="menu" className="text-[22px]" /></button>
        </div>
      </header>
      <header className="border-b border-light-outline-variant px-gutter-lg py-3 flex flex-wrap items-center justify-between gap-gutter-md bg-light-surface">
        <Breadcrumbs items={crumbs} />
        <div className="flex items-center gap-gutter-md">
          {badge && <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-tint text-light-primary font-label text-label-sm">{badge}</span>}
          <div className="hidden lg:block"><HeaderTools /></div>
        </div>
      </header>
    </>
  );
}

/** Standard page: top bar + main column + heading block (same structure as the Stitch screen). */
export default function Page({ crumbs = [], badge, title, subtitle, actions, children, wide = false }) {
  return (
    <>
      <TopBar crumbs={crumbs} badge={badge} />
      <main className={`flex-1 px-gutter-md sm:px-gutter-lg py-gutter-xl ${wide ? 'max-w-7xl' : 'max-w-6xl'} w-full mx-auto flex flex-col gap-gutter-xl`}>
        {(title || actions) && (
          <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">{title}</h1>
              {subtitle && <p className="font-body text-body-md text-light-on-surface-variant text-pretty">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-gutter-sm">{actions}</div>}
          </section>
        )}
        {children}
      </main>
    </>
  );
}

export function Section({ title, action, children }) {
  return (
    <section className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-md">
        <h2 className="font-headline text-headline-md text-light-on-surface">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
