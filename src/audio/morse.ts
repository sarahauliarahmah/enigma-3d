import { sound } from './soundEngine';

export const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};

export const toMorse = (text: string) =>
  text.toUpperCase().split('').map((c) => (c === ' ' ? '/' : MORSE[c] ?? '')).filter(Boolean).join(' ');

export interface MorseHandlers {
  onSignal: (on: boolean) => void;
  onChar: (index: number) => void;
  onDone: () => void;
}

/**
 * Plays text as Morse (audio + signal callbacks). Returns a stop function.
 * Timing: PARIS standard, `wpm` words per minute.
 */
export function playMorse(text: string, h: MorseHandlers, wpm = 18): () => void {
  const osc = sound.morseOscillator();
  const unit = 1.2 / wpm;
  const timers: number[] = [];
  const t0 = osc ? osc.now() + 0.1 : 0;
  let t = 0;
  const at = (sec: number, fn: () => void) => timers.push(window.setTimeout(fn, (sec + 0.1) * 1000));
  const chars = text.toUpperCase().split('');
  chars.forEach((c, i) => {
    if (c === ' ') { t += unit * 4; return; } // 7 total with trailing 3
    const code = MORSE[c];
    if (!code) return;
    at(t, () => h.onChar(i));
    for (const sym of code) {
      const d = sym === '.' ? unit : unit * 3;
      osc?.start(t0 + t, d);
      at(t, () => h.onSignal(true));
      at(t + d, () => h.onSignal(false));
      t += d + unit;
    }
    t += unit * 2;
  });
  at(t + 0.1, () => { h.onSignal(false); h.onDone(); osc?.stop(); });
  return () => {
    timers.forEach((id) => clearTimeout(id));
    osc?.stop();
    h.onSignal(false);
  };
}
