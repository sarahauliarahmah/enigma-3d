import { useState, type ReactNode } from 'react';
import { useT } from '../../i18n/strings';

/** Collapsible HUD panel shell. */
export function Panel({ title, subtitle, children, className = '', defaultOpen = true, id }: {
  title: string; subtitle?: string; children: ReactNode; className?: string; defaultOpen?: boolean; id: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section id={id} className={`hud pointer-events-auto flex min-h-0 flex-col ${className}`}>
      <div className="flex items-start justify-between gap-2 px-4 pt-3 pb-2">
        <div>
          <h2 className="hud-title">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>}
        </div>
        <button className="btn btn-icon h-7! w-7!" onClick={() => setOpen(!open)} aria-label={open ? t('panelHide') : t('panelShow')} title={open ? t('panelHide') : t('panelShow')}>
          <span className={`text-[10px] transition-transform ${open ? '' : 'rotate-180'}`}>▲</span>
        </button>
      </div>
      {open && <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>}
    </section>
  );
}
