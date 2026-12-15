import { useEffect } from 'react';
import { isLetter } from './engine/enigmaEngine';
import { Scene } from './components/3d/Scene';
import { TopBar } from './components/ui/TopBar';
import { KeySheetPanel } from './components/ui/KeySheetPanel';
import { OperatorPad } from './components/ui/OperatorPad';
import { CircuitTracePanel } from './components/ui/CircuitTracePanel';
import { TeardownPanel } from './components/ui/TeardownPanel';
import { InspectPanel } from './components/ui/InspectPanel';
import { EducationPanel } from './components/ui/EducationPanel';
import { CameraBar } from './components/ui/CameraBar';
import { useEnigma } from './store/useEnigma';
import { useT } from './i18n/strings';

export function App() {
  const t = useT();
  const mode = useEnigma((s) => s.mode);
  const learnChapter = useEnigma((s) => s.learn.chapter);
  const pressKey = useEnigma((s) => s.pressKey);
  const releaseKey = useEnigma((s) => s.releaseKey);
  const toast = useEnigma((s) => s.toast);

  // Physical computer keyboard support (hold A-Z to keep the lamp glowing, release to extinguish)
  useEffect(() => {
    const isFormField = (el: EventTarget | null) =>
      el instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isFormField(e.target)) return;
      if (isLetter(e.key)) {
        e.preventDefault();
        pressKey(e.key.toUpperCase());
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isLetter(e.key)) {
        releaseKey();
      }
    };

    const onPointerUp = () => {
      releaseKey();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('blur', onPointerUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onPointerUp);
    };
  }, [pressKey, releaseKey]);

  // Auto-dismiss toast notifications
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => {
      useEnigma.setState((s) => (s.toast?.id === toast.id ? { toast: null } : s));
    }, 2800);
    return () => clearTimeout(id);
  }, [toast]);

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      {/* Full-bleed 3D WebGL viewport */}
      <div className="absolute inset-0">
        <Scene />
      </div>

      {/* Non-blocking HUD overlay */}
      <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between gap-2.5 p-2.5 sm:p-3.5">
        <TopBar />

        <main className="grid min-h-0 flex-1 grid-cols-1 items-start gap-2.5 lg:grid-cols-[345px_1fr_360px]">
          {/* Left column adapts to active mode */}
          <div className="max-h-[44vh] min-h-0 overflow-y-auto lg:max-h-full">
            {mode === 'play' && <KeySheetPanel defaultOpen={true} />}
            {mode === 'teardown' && <TeardownPanel />}
            {mode === 'learn' && <EducationPanel />}
          </div>

          {/* Center stays unobstructed for 3D Enigma Machine interaction */}
          <div className="hidden lg:block" />

          {/* Right column adapts to active mode */}
          <div className="flex max-h-[44vh] min-h-0 flex-col gap-2.5 overflow-y-auto lg:max-h-full">
            {mode === 'play' && (
              <>
                <OperatorPad defaultOpen={true} />
                <CircuitTracePanel defaultOpen={true} />
              </>
            )}
            {mode === 'teardown' && (
              <>
                <InspectPanel />
                <CircuitTracePanel defaultOpen={false} />
              </>
            )}
            {mode === 'learn' && (
              <>
                {learnChapter === 2 ? (
                  <KeySheetPanel defaultOpen={true} />
                ) : (
                  <>
                    <OperatorPad defaultOpen={true} />
                    <CircuitTracePanel defaultOpen={true} />
                  </>
                )}
              </>
            )}
          </div>
        </main>

        <CameraBar />
      </div>

      {/* Toast message */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="toast-in hud pointer-events-none fixed bottom-20 left-1/2 z-30 -translate-x-1/2 px-4 py-2 text-[12px] text-[#f1e6c8]"
        >
          {t(toast.key)}
        </div>
      )}
    </div>
  );
}

export default App;
