import { useEffect, useRef, useState } from 'react';
import { formatGroups } from '../../engine/enigmaEngine';
import { playMorse, toMorse } from '../../audio/morse';
import { useT } from '../../i18n/strings';
import { useEnigma } from '../../store/useEnigma';
import { Panel } from './Panel';

export function OperatorPad({ defaultOpen = true }: { defaultOpen?: boolean }) {
  const t = useT();
  const tapeIn = useEnigma((s) => s.tapeIn);
  const tapeOut = useEnigma((s) => s.tapeOut);
  const clearTape = useEnigma((s) => s.clearTape);
  const morse = useEnigma((s) => s.morse);
  const setMorse = useEnigma((s) => s.setMorse);

  const [copied, setCopied] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      stopRef.current?.();
    };
  }, []);

  const groupedIn = formatGroups(tapeIn, 5);
  const groupedOut = formatGroups(tapeOut, 5);

  const handleCopy = async () => {
    if (!groupedOut) return;
    try {
      await navigator.clipboard.writeText(groupedOut);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  const handleClear = () => {
    stopRef.current?.();
    stopRef.current = null;
    setMorse({ playing: false, signal: false, charIndex: -1 });
    clearTape();
  };

  const toggleMorse = () => {
    if (morse.playing) {
      stopRef.current?.();
      stopRef.current = null;
      setMorse({ playing: false, signal: false, charIndex: -1 });
      return;
    }
    if (!groupedOut) return;
    setMorse({ playing: true, signal: false, charIndex: 0 });
    stopRef.current = playMorse(groupedOut, {
      onSignal: (on) => setMorse({ signal: on }),
      onChar: (idx) => setMorse({ charIndex: idx }),
      onDone: () => {
        stopRef.current = null;
        setMorse({ playing: false, signal: false, charIndex: -1 });
      },
    });
  };

  return (
    <Panel id="panel-operator" title={t('operatorPad')} subtitle={t('operatorSub')} defaultOpen={defaultOpen}>
      {/* Vintage Wehrmacht operator log sheet */}
      <div className="paper mb-2.5 px-3 py-2 text-[12px] leading-[24px]">
        <div className="flex items-center justify-between text-[10px] tracking-widest uppercase opacity-65">
          <span>{t('plaintext')}</span>
          <span>{tapeIn.length} CHR</span>
        </div>
        <div className="min-h-[24px] break-words tracking-[0.14em] text-[#4c4030]">
          {groupedIn || <span className="opacity-40">----- ----- -----</span>}
        </div>

        <div className="mt-1 flex items-center justify-between text-[10px] tracking-widest uppercase opacity-65">
          <span>{t('ciphertext')}</span>
          <span>5-GRUPPEN</span>
        </div>
        <div id="ciphertext-output" className="min-h-[24px] break-words font-bold tracking-[0.16em] text-[#1a140b]">
          {groupedOut ? (
            groupedOut.split('').map((ch, idx) => (
              <span
                key={idx}
                className={morse.playing && morse.charIndex === idx ? 'rounded bg-[#d4a949] px-0.5 text-black' : ''}
              >
                {ch}
              </span>
            ))
          ) : (
            <span className="font-normal opacity-40">----- ----- -----</span>
          )}
        </div>
      </div>

      {/* Morse Radio Transmitter Box */}
      <div className="mb-2 rounded-lg border border-[var(--color-line)] bg-black/35 px-2.5 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {/* Signal Lamp */}
            <span
              aria-label="Morse signal lamp"
              className={`inline-block h-3.5 w-3.5 rounded-full border transition-all duration-75 ${
                morse.signal
                  ? 'border-[#ffe29a] bg-[#ffb938] shadow-[0_0_14px_3px_rgba(255,185,56,0.9)]'
                  : 'border-white/15 bg-[#261f14]'
              }`}
            />
            <span className="text-[11px] text-slate-300">
              {morse.playing ? t('morseTx') : t('morseIdle')}
            </span>
          </div>
          <button
            id="btn-morse"
            className={`btn h-7! px-2.5! text-[11px]! ${morse.playing ? 'btn-on' : 'btn-brass'}`}
            disabled={!tapeOut && !morse.playing}
            onClick={toggleMorse}
          >
            {morse.playing ? `■ ${t('morseStop')}` : `((•)) ${t('morseSend')}`}
          </button>
        </div>
        {tapeOut && (
          <div className="scroll-thin mt-2 max-h-12 overflow-y-auto text-[11px] tracking-wider text-brass/90">
            {toMorse(groupedOut.slice(-35))}
          </div>
        )}
      </div>

      {/* Pad actions */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-400">{t('hintKeys')}</span>
        <div className="flex items-center gap-1.5">
          <button id="btn-copy-tape" className="btn h-7! px-2.5! text-[11px]!" disabled={!tapeOut} onClick={handleCopy}>
            {copied ? t('copied') : t('copy')}
          </button>
          <button id="btn-clear-tape" className="btn h-7! px-2.5! text-[11px]!" disabled={!tapeIn && !tapeOut} onClick={handleClear}>
            {t('clear')}
          </button>
        </div>
      </div>
    </Panel>
  );
}
