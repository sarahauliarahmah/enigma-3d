import { ringLabel } from '../../engine/enigmaEngine';
import { useT, type StrKey } from '../../i18n/strings';
import { useEnigma, type CameraPreset } from '../../store/useEnigma';

const CAMERAS: { id: CameraPreset; label: StrKey }[] = [
  { id: 'full', label: 'camFull' },
  { id: 'rotor', label: 'camRotor' },
  { id: 'keyboard', label: 'camKeyboard' },
  { id: 'plugboard', label: 'camPlugboard' },
  { id: 'ratchet', label: 'camRatchet' },
];

export function CameraBar() {
  const t = useT();
  const cam = useEnigma((s) => s.camera.preset);
  const setCamera = useEnigma((s) => s.setCamera);
  const lidOpen = useEnigma((s) => s.lidOpen);
  const toggleLid = useEnigma((s) => s.toggleLid);
  const xray = useEnigma((s) => s.xray);
  const toggleXray = useEnigma((s) => s.toggleXray);
  const muted = useEnigma((s) => s.muted);
  const toggleMute = useEnigma((s) => s.toggleMute);
  const labels = useEnigma((s) => s.labels);
  const toggleLabels = useEnigma((s) => s.toggleLabels);
  const positions = useEnigma((s) => s.positions);
  const litLamp = useEnigma((s) => s.litLamp);

  const handleXray = () => {
    // If closing lid hid internals, keep X-Ray helpful from any angle
    toggleXray();
  };

  return (
    <footer className="pointer-events-auto hud flex flex-wrap items-center justify-between gap-2 px-3 py-2">
      {/* Live 3-window readout + active lamp indicator */}
      <div className="flex items-center gap-2 pr-1">
        <span className="hud-label hidden sm:inline">{t('window')}</span>
        <div className="flex items-center gap-1 rounded-lg border border-[var(--color-line)] bg-black/45 px-2 py-1">
          {positions.map((p, idx) => (
            <span
              key={idx}
              className="flex h-6 w-6 items-center justify-center rounded bg-[#e8dec0] text-[12px] font-bold text-[#1c1710]"
            >
              {ringLabel(p, labels)}
            </span>
          ))}
        </div>
        <div
          title="Lamp"
          className={`flex h-8 w-8 items-center justify-center rounded-full border text-[13px] font-bold transition-all ${
            litLamp
              ? 'border-[#ffd27d] bg-[#ffb347]/25 text-[#ffd27d] shadow-[0_0_16px_rgba(255,179,71,0.65)]'
              : 'border-white/10 bg-black/30 text-slate-600'
          }`}
        >
          {litLamp ?? '•'}
        </div>
      </div>

      {/* Camera Presets */}
      <div className="seg overflow-x-auto" role="group" aria-label="Camera views">
        {CAMERAS.map((c) => (
          <button
            key={c.id}
            id={`cam-${c.id}`}
            data-active={cam === c.id}
            onClick={() => setCamera(c.id)}
          >
            {t(c.label)}
          </button>
        ))}
      </div>

      {/* Machine Inspection Toggles */}
      <div className="flex items-center gap-1.5">
        <button id="btn-xray" className={`btn h-8! px-2.5! text-[11px]! ${xray ? 'btn-on' : ''}`} onClick={handleXray}>
          ◈ {t('xray')}
        </button>
        <button id="btn-lid" className={`btn h-8! px-2.5! text-[11px]! ${lidOpen ? 'btn-on' : ''}`} onClick={toggleLid}>
          {t('lid')}
        </button>
        <button id="btn-labels" className="btn h-8! px-2.5! text-[11px]!" onClick={toggleLabels} title={t('labels')}>
          {labels === 'alpha' ? 'A–Z' : '01–26'}
        </button>
        <button id="btn-sound" className={`btn h-8! px-2.5! text-[11px]! ${!muted ? 'btn-on' : ''}`} onClick={toggleMute}>
          {muted ? '🔇' : '🔊'} <span className="hidden md:inline">{t('sound')}</span>
        </button>
      </div>
    </footer>
  );
}
