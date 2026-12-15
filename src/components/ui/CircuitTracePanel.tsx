import type { Stage } from '../../engine/enigmaEngine';
import { useT, type StrKey } from '../../i18n/strings';
import { SIGNAL_MAX_STEP, useEnigma } from '../../store/useEnigma';
import { Panel } from './Panel';

const STAGE_LABELS: Record<Stage, StrKey> = {
  key: 'stKey',
  plugIn: 'stPlugIn',
  etwIn: 'stEtw',
  R: 'stR',
  M: 'stM',
  L: 'stL',
  UKW: 'stUKW',
  Lb: 'stLb',
  Mb: 'stMb',
  Rb: 'stRb',
  etwOut: 'stEtw',
  plugOut: 'stPlugOut',
  lamp: 'stLamp',
};

// Map each displayed chip to its 3D signal segment index (0..13) for live sync highlighting
const DISPLAY_CHIPS: { stage: Stage; segIdx: number }[] = [
  { stage: 'key', segIdx: 0 },
  { stage: 'plugIn', segIdx: 1 },
  { stage: 'R', segIdx: 3 },
  { stage: 'M', segIdx: 4 },
  { stage: 'L', segIdx: 5 },
  { stage: 'UKW', segIdx: 6 },
  { stage: 'Lb', segIdx: 7 },
  { stage: 'Mb', segIdx: 8 },
  { stage: 'Rb', segIdx: 9 },
  { stage: 'plugOut', segIdx: 11 },
  { stage: 'lamp', segIdx: 13 },
];

export function CircuitTracePanel({ defaultOpen = true }: { defaultOpen?: boolean }) {
  const t = useT();
  const trace = useEnigma((s) => s.lastTrace);
  const lastStep = useEnigma((s) => s.lastStep);
  const xray = useEnigma((s) => s.xray);
  const signal = useEnigma((s) => s.signal);
  const setSignal = useEnigma((s) => s.setSignal);
  const stepSignal = useEnigma((s) => s.stepSignal);
  const replaySignal = useEnigma((s) => s.replaySignal);

  const changeCount = trace?.filter((step) => step.changed).length ?? 0;
  const activeSeg = Math.floor(Math.max(0, signal.progress - 0.01));

  const togglePlay = () => {
    if (!trace) return;
    if (signal.playing) {
      setSignal({ playing: false });
      return;
    }
    if (!xray || !signal.active || signal.progress >= SIGNAL_MAX_STEP) {
      replaySignal();
    } else {
      setSignal({ playing: true, active: true });
    }
  };

  return (
    <Panel id="panel-circuit" title={t('circuit')} defaultOpen={defaultOpen}>
      {!trace ? (
        <p className="text-[11px] text-slate-400">{t('circuitEmpty')}</p>
      ) : (
        <div className="space-y-2">
          {/* Slow-motion / step-by-step 3D current flow transport bar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[var(--color-line)] bg-black/35 px-2.5 py-1.5">
            <div className="flex items-center gap-1">
              <button
                id="btn-sig-prev"
                className="btn h-6! w-6! px-0! text-[11px]!"
                onClick={() => stepSignal(-1)}
                title="Step -1"
              >
                ‹
              </button>
              <button
                id="btn-sig-play"
                className={`btn h-6! px-2! text-[11px]! ${signal.playing ? 'btn-on' : 'btn-brass'}`}
                onClick={togglePlay}
              >
                {signal.playing ? `❚❚ ${t('sigPause')}` : `▶ ${t('sigPlay')}`}
              </button>
              <button
                id="btn-sig-next"
                className="btn h-6! w-6! px-0! text-[11px]!"
                onClick={() => stepSignal(1)}
                title="Step +1"
              >
                ›
              </button>
              <button
                id="btn-sig-replay"
                className="btn h-6! px-2! text-[11px]!"
                onClick={replaySignal}
                title={t('sigReplay')}
              >
                ↺
              </button>
            </div>

            <div className="flex items-center gap-1 text-[10px]">
              {[0.5, 1, 2].map((spd) => (
                <button
                  key={spd}
                  onClick={() => setSignal({ speed: spd })}
                  className={`rounded px-1.5 py-0.5 ${
                    signal.speed === spd ? 'bg-brass/25 text-brass' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">
              <strong className="text-[#f1e6c8]">{trace[0].letter}</strong>
              {' → '}
              <strong className="kbd-glow text-[#ffb938]">{trace[trace.length - 1].letter}</strong>
            </span>
            <span className="text-radar">{changeCount} {t('changes')}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {DISPLAY_CHIPS.map(({ stage, segIdx }, idx) => {
              const step = trace.find((st) => st.stage === stage)!;
              const isEndpoint = idx === 0 || idx === DISPLAY_CHIPS.length - 1;
              const isReflector = stage === 'UKW';
              const isCurrent3D = xray && signal.active && Math.abs(activeSeg - segIdx) <= (segIdx === 1 || segIdx === 11 ? 1 : 0);
              return (
                <div key={stage} className="trace-in flex items-center gap-1" style={{ animationDelay: `${idx * 18}ms` }}>
                  <button
                    type="button"
                    onClick={() => {
                      useEnigma.setState((s) => ({
                        xray: true,
                        signal: { ...s.signal, active: true, playing: false, progress: segIdx + 0.85 },
                      }));
                    }}
                    className={`flex cursor-pointer flex-col items-center rounded-md border px-1.5 py-0.5 text-center transition-all ${
                      isCurrent3D
                        ? 'scale-105 border-amber-300 bg-amber-400/25 text-white shadow-[0_0_12px_rgba(255,190,66,0.5)]'
                        : isReflector
                          ? 'border-brass/50 bg-brass/15 text-brass'
                          : isEndpoint
                            ? 'border-white/20 bg-white/10 text-[#f1e6c8]'
                            : step.changed
                              ? 'border-radar/35 bg-radar/10 text-radar'
                              : 'border-white/10 bg-black/30 text-slate-400'
                    }`}
                  >
                    <span className="text-[9px] uppercase tracking-wider opacity-75">{t(STAGE_LABELS[stage])}</span>
                    <span className="text-[12px] font-semibold">{step.letter}</span>
                  </button>
                  {idx < DISPLAY_CHIPS.length - 1 && <span className="text-[10px] text-slate-500">→</span>}
                </div>
              );
            })}
          </div>

          {lastStep?.doubleStep && (
            <div className="rounded-lg border border-brass/40 bg-brass/10 px-2.5 py-1.5 text-[11px] text-brass">
              ⚙ {t('doubleStep')}
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
