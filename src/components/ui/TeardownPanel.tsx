import { ALPHABET, ROTOR_NAMES, ROTORS, ringLabel } from '../../engine/enigmaEngine';
import { useT } from '../../i18n/strings';
import { useEnigma, type Slot } from '../../store/useEnigma';
import { Panel } from './Panel';

const SLOTS: Slot[] = [0, 1, 2];

export function TeardownPanel() {
  const t = useT();
  const explode = useEnigma((s) => s.explode);
  const setExplode = useEnigma((s) => s.setExplode);
  const lidOpen = useEnigma((s) => s.lidOpen);
  const toggleLid = useEnigma((s) => s.toggleLid);
  const assembly = useEnigma((s) => s.assembly);
  const rotors = useEnigma((s) => s.rotors);
  const rings = useEnigma((s) => s.rings);
  const toggleRotorCover = useEnigma((s) => s.toggleRotorCover);
  const toggleLampPanel = useEnigma((s) => s.toggleLampPanel);
  const removeRotorSlot = useEnigma((s) => s.removeRotorSlot);
  const installRotorSlot = useEnigma((s) => s.installRotorSlot);
  const selectBenchRotor = useEnigma((s) => s.selectBenchRotor);
  const setBenchRotorRing = useEnigma((s) => s.setBenchRotorRing);
  const reassembleAll = useEnigma((s) => s.reassembleAll);

  const slotLabels = [t('left'), t('middle'), t('right')];
  const benchRotor = assembly.selectedBenchRotor;
  const benchRing = assembly.rotorRings[benchRotor];

  const isRotorMounted = (name: typeof benchRotor) =>
    rotors.some((r, idx) => r === name && !assembly.removedSlots[idx]);

  return (
    <Panel id="panel-teardown" title={t('explodedTitle')} subtitle={t('explodedSub')} defaultOpen={true} className="max-h-full">
      {/* 1. Exploded View Slider (0% - 100%) */}
      <div className="mb-4 rounded-xl border border-[var(--color-line)] bg-black/35 p-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="hud-label text-slate-200!">{t('explodedSlider')}</span>
          <span className="font-semibold text-brass">{Math.round(explode * 100)}%</span>
        </div>
        <input
          id="slider-explode"
          type="range"
          min={0}
          max={100}
          value={Math.round(explode * 100)}
          onChange={(e) => setExplode(Number(e.target.value) / 100)}
          className="h-2 w-full cursor-pointer accent-[#d4a949]"
        />
        <div className="mt-2 flex items-center justify-between gap-1.5">
          {[0, 0.35, 0.7, 1].map((preset) => (
            <button
              key={preset}
              onClick={() => setExplode(preset)}
              className={`btn h-6! flex-1 px-1.5! text-[10px]! ${Math.abs(explode - preset) < 0.04 ? 'btn-on' : ''}`}
            >
              {Math.round(preset * 100)}%
            </button>
          ))}
        </div>
      </div>

      {/* 2. Manual Disassembly & Snap-Back Controls */}
      <div className="mb-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="hud-label text-slate-300!">{t('manualAssembly')}</span>
          <button id="btn-assemble-all" className="btn h-6! px-2! text-[10px]!" onClick={reassembleAll}>
            ↺ {t('assembleAll')}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-1.5 text-[11px]">
          <PartToggleRow
            label={t('partLid')}
            active={!lidOpen}
            statusText={lidOpen ? t('stateOpen') : t('stateClosed')}
            onToggle={toggleLid}
          />
          <PartToggleRow
            label={t('partRotorCover')}
            active={!assembly.rotorCoverRemoved}
            statusText={assembly.rotorCoverRemoved ? t('stateRemoved') : t('stateMounted')}
            onToggle={toggleRotorCover}
          />
          <PartToggleRow
            label={t('partLampPanel')}
            active={!assembly.lampPanelRemoved}
            statusText={assembly.lampPanelRemoved ? t('stateRemoved') : t('stateMounted')}
            onToggle={toggleLampPanel}
          />
        </div>
      </div>

      {/* 3. Rotor Spindle (3 Active Slots) & 5-Rotor Historical Rack (I-V) */}
      <div className="space-y-2.5 rounded-xl border border-[var(--color-line)] bg-black/30 p-3">
        <span className="hud-label block text-slate-200!">{t('spindleTitle')}</span>
        <p className="text-[11px] leading-relaxed text-slate-400">{t('spindleHint')}</p>

        {/* 3 Spindle Slots */}
        <div className="grid grid-cols-3 gap-1.5">
          {SLOTS.map((slot) => {
            const removed = assembly.removedSlots[slot];
            const rName = rotors[slot];
            return (
              <div
                key={slot}
                className={`flex flex-col items-center rounded-lg border p-2 text-center ${
                  removed
                    ? 'border-dashed border-radar/60 bg-radar/10'
                    : 'border-white/10 bg-white/5'
                }`}
              >
                <span className="text-[9px] uppercase tracking-wider text-slate-400">{slotLabels[slot]}</span>
                {!removed ? (
                  <>
                    <span className="my-1 text-[15px] font-bold text-[#f1e6c8]">Rotor {rName}</span>
                    <span className="mb-1.5 text-[10px] text-slate-400">Ring {ringLabel(rings[slot], 'num')}·{ringLabel(rings[slot])}</span>
                    <button
                      id={`btn-remove-rotor-${slot}`}
                      className="btn h-6! w-full px-1.5! text-[10px]!"
                      onClick={() => removeRotorSlot(slot)}
                    >
                      ↑ {t('removeRotor')}
                    </button>
                  </>
                ) : (
                  <>
                    <span className="my-1.5 text-[10px] text-radar">{t('emptySlot')}</span>
                    <button
                      id={`btn-install-rotor-${slot}`}
                      className="btn btn-brass h-6! w-full px-1.5! text-[10px]!"
                      onClick={() => installRotorSlot(slot, benchRotor)}
                    >
                      ↓ + {benchRotor}
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* 5-Rotor Rack (Rotor I - V) */}
        <div className="pt-1">
          <span className="hud-label mb-1.5 block">{t('rackTitle')}</span>
          <div className="grid grid-cols-5 gap-1">
            {ROTOR_NAMES.map((r) => {
              const selected = benchRotor === r;
              const mounted = isRotorMounted(r);
              return (
                <button
                  key={r}
                  id={`rack-rotor-${r}`}
                  onClick={() => selectBenchRotor(r)}
                  className={`flex flex-col items-center rounded-lg border py-1.5 text-center transition-all ${
                    selected
                      ? 'border-brass bg-brass/20 text-[#f5ebd0]'
                      : mounted
                        ? 'border-white/10 bg-white/5 text-slate-400'
                        : 'border-radar/30 bg-radar/10 text-radar hover:bg-radar/20'
                  }`}
                >
                  <span className="text-[12px] font-bold">{r}</span>
                  <span className="text-[9px] opacity-75">
                    {mounted ? '●' : `N:${ROTORS[r].notch}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detached Rotor Ringstellung Adjuster */}
        <div className="rounded-lg border border-brass/30 bg-brass/10 p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#f1e6c8]">Rotor {benchRotor} (Notch {ROTORS[benchRotor].notch})</span>
            <span className="text-[10px] text-brass">{isRotorMounted(benchRotor) ? t('inUse') : t('stateRemoved')}</span>
          </div>
          <label className="mb-1 block text-[10px] text-slate-300">{t('detachedRing')}</label>
          <div className="flex items-center gap-1.5">
            <button className="btn h-7! w-8! px-0!" onClick={() => setBenchRotorRing(benchRotor, benchRing - 1)}>−</button>
            <select
              id="bench-ring-select"
              className="select h-7! text-center text-[12px]!"
              value={benchRing}
              onChange={(e) => setBenchRotorRing(benchRotor, Number(e.target.value))}
            >
              {[...ALPHABET].map((_, k) => (
                <option key={k} value={k}>
                  Ring {ringLabel(k, 'num')} · {ringLabel(k)}
                </option>
              ))}
            </select>
            <button className="btn h-7! w-8! px-0!" onClick={() => setBenchRotorRing(benchRotor, benchRing + 1)}>+</button>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function PartToggleRow({
  label,
  active,
  statusText,
  onToggle,
}: {
  label: string;
  active: boolean;
  statusText: string;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-[var(--color-line)] bg-black/25 px-2.5 py-1.5">
      <span className="text-slate-200">{label}</span>
      <button onClick={onToggle} className={`btn h-6! px-2.5! text-[10px]! ${active ? 'btn-on' : ''}`}>
        {statusText}
      </button>
    </div>
  );
}
