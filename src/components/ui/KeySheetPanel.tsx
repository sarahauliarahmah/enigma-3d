import { useT } from '../../i18n/strings';
import { useEnigma, type Slot } from '../../store/useEnigma';
import { ALPHABET, MAX_PLUG_CABLES, ROTOR_NAMES, ROTORS, ringLabel, type RotorName } from '../../engine/enigmaEngine';
import { Panel } from './Panel';
import { CABLE_COLORS } from '../3d/materials';

const SLOTS: Slot[] = [0, 1, 2];

export function KeySheetPanel({ defaultOpen }: { defaultOpen: boolean }) {
  const t = useT();
  const s = useEnigma();
  const slotName = [t('left'), t('middle'), t('right')];

  return (
    <Panel id="panel-keysheet" title={t('keySheet')} subtitle={t('keySheetSub')} defaultOpen={defaultOpen} className="max-h-full">
      {/* column header */}
      <div className="grid grid-cols-[88px_1fr_1fr_1fr] items-center gap-2 pb-1.5">
        <span />
        {SLOTS.map((i) => <span key={i} className="hud-label text-center">{slotName[i]}</span>)}
      </div>

      {/* 1. Walzenlage */}
      <Row label={t('walzenlage')} n="I">
        {SLOTS.map((i) => (
          <select key={i} id={`rotor-${i}`} className="select text-center" value={s.rotors[i]}
            onChange={(e) => s.setRotor(i, e.target.value as RotorName)}>
            {ROTOR_NAMES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        ))}
      </Row>
      <div className="mb-3 grid grid-cols-[88px_1fr_1fr_1fr] gap-2 text-center text-[10px] text-slate-500">
        <span />
        {SLOTS.map((i) => <span key={i}>notch {ROTORS[s.rotors[i]].notch}</span>)}
      </div>

      {/* 2. Ringstellung */}
      <Row label={t('ringstellung')} n="II">
        {SLOTS.map((i) => (
          <select key={i} id={`ring-${i}`} className="select text-center" value={s.rings[i]}
            onChange={(e) => s.setRing(i, Number(e.target.value))}>
            {[...ALPHABET].map((_, k) => <option key={k} value={k}>{ringLabel(k, 'num')} · {ringLabel(k)}</option>)}
          </select>
        ))}
      </Row>

      {/* 3. Grundstellung */}
      <Row label={t('grundstellung')} n="III">
        {SLOTS.map((i) => (
          <div key={i} className="flex h-[34px] items-stretch overflow-hidden rounded-lg border border-[var(--color-line)] bg-black/35">
            <button id={`pos-down-${i}`} className="w-7 text-slate-400 hover:bg-white/10 hover:text-white" onClick={() => s.nudgePosition(i, -1)} aria-label="-1">‹</button>
            <span className="flex flex-1 items-center justify-center text-[15px] font-semibold text-[#f1e6c8]">{ringLabel(s.positions[i], s.labels)}</span>
            <button id={`pos-up-${i}`} className="w-7 text-slate-400 hover:bg-white/10 hover:text-white" onClick={() => s.nudgePosition(i, 1)} aria-label="+1">›</button>
          </div>
        ))}
      </Row>

      <div className="mb-4 flex items-center justify-between rounded-lg bg-black/25 px-3 py-2 text-[11px]">
        <span className="text-slate-400">{t('reflector')}</span>
        <span className="text-[#f1e6c8]">{t('ukwB')}</span>
      </div>

      {/* 4. Steckerverbindungen */}
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-2">
          <span className="font-[family-name:var(--font-cond)] text-[10px] text-brass-dim">IV</span>
          <span className="hud-label text-slate-300!">{t('stecker')}</span>
        </span>
        <span className="text-[11px] text-slate-400">{s.plugboard.length}/{MAX_PLUG_CABLES} {t('plugCount')}</span>
      </div>
      <p className="mb-2.5 text-[11px] leading-relaxed text-slate-400">
        {s.pendingPlug ? <span className="text-brass">{t('pendingPlug')} {s.pendingPlug}…</span> : t('plugHint')}
      </p>
      <div className="mb-3 grid grid-cols-9 gap-1">
        {[...ALPHABET].map((l) => {
          const idx = s.plugboard.findIndex((p) => p.includes(l));
          const pending = s.pendingPlug === l;
          return (
            <button key={l} id={`plug-${l}`} onClick={() => s.togglePlug(l)}
              className={`relative h-7 rounded-md text-[12px] transition-colors ${pending ? 'bg-brass/30 text-brass' : idx >= 0 ? 'text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'}`}
              style={idx >= 0 ? { background: CABLE_COLORS[idx % CABLE_COLORS.length] } : undefined}>
              {l}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {s.plugboard.map((p, i) => (
          <span key={p.join('')} className="chip text-white" style={{ background: CABLE_COLORS[i % CABLE_COLORS.length] }}>{p[0]}↔{p[1]}</span>
        ))}
        {s.plugboard.length > 0 && (
          <button className="btn h-6! px-2! text-[11px]!" onClick={s.clearPlugboard}>{t('clearPlugs')}</button>
        )}
      </div>
    </Panel>
  );
}

function Row({ label, n, children }: { label: string; n: string; children: React.ReactNode }) {
  return (
    <div className="mb-2 grid grid-cols-[88px_1fr_1fr_1fr] items-center gap-2">
      <span className="flex items-center gap-2 leading-tight">
        <span className="font-[family-name:var(--font-cond)] text-[10px] text-brass-dim">{n}</span>
        <span className="text-[11px] text-slate-300">{label}</span>
      </span>
      {children}
    </div>
  );
}
