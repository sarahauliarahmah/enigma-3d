import { useT } from '../../i18n/strings';
import { useEnigma, type Mode } from '../../store/useEnigma';

export function TopBar() {
  const t = useT();
  const mode = useEnigma((s) => s.mode);
  const setMode = useEnigma((s) => s.setMode);
  const lang = useEnigma((s) => s.lang);
  const toggleLang = useEnigma((s) => s.toggleLang);
  const reset = useEnigma((s) => s.resetSettings);
  const random = useEnigma((s) => s.randomKey);
  const modes: { id: Mode; label: string }[] = [
    { id: 'play', label: t('modePlay') },
    { id: 'teardown', label: t('modeTeardown') },
    { id: 'learn', label: t('modeLearn') },
  ];
  return (
    <header className="pointer-events-auto hud flex flex-wrap items-center gap-2.5 px-3.5 py-2">
      <div className="flex items-baseline gap-2.5 pr-1">
        <h1 className="font-[family-name:var(--font-cond)] text-[18px] font-semibold tracking-[0.18em] text-[#f1e6c8]">
          {t('appTitle').toUpperCase()}
        </h1>
        <span className="hidden text-[11px] tracking-[0.05em] text-slate-400 2xl:inline">{t('appSub')}</span>
      </div>
      <nav className="seg overflow-x-auto" aria-label="mode">
        {modes.map((m) => (
          <button key={m.id} id={`mode-${m.id}`} data-active={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-1.5">
        <button id="btn-random" className="btn btn-brass h-8! px-2.5! text-[11px]!" onClick={random}>⚄ {t('randomKey')}</button>
        <button id="btn-reset" className="btn h-8! px-2.5! text-[11px]!" onClick={reset}>↺ {t('reset')}</button>
        <button id="btn-lang" className="btn h-8! px-2.5! text-[11px]!" onClick={toggleLang} aria-label="language">
          <span className={lang === 'id' ? 'text-brass' : 'text-slate-500'}>ID</span>
          <span className="text-slate-600">/</span>
          <span className={lang === 'en' ? 'text-brass' : 'text-slate-500'}>EN</span>
        </button>
      </div>
    </header>
  );
}
