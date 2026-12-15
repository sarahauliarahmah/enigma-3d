/**
 * enigmaEngine.ts — Historically accurate Enigma I (Wehrmacht/Heer) cipher logic.
 *
 * Pure, framework-free TypeScript. No React / Three.js imports here so the engine
 * can be unit-tested and reused by the 3D view, the UI and the education module.
 *
 * Signal path (one key press):
 *   key → Steckerbrett → ETW (Eintrittswalze, identity on Enigma I)
 *       → right rotor → middle rotor → left rotor → UKW-B (reflector)
 *       → left rotor⁻¹ → middle rotor⁻¹ → right rotor⁻¹ → ETW → Steckerbrett → lamp
 *
 * Stepping happens mechanically BEFORE the current flows (the key travel first
 * pushes the pawls, then closes the switch), including the famous double-step
 * anomaly of the middle rotor.
 */

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const mod = (n: number, m = 26): number => ((n % m) + m) % m;
export const toIndex = (c: string): number => c.toUpperCase().charCodeAt(0) - 65;
export const toLetter = (i: number): string => ALPHABET[mod(i)];
export const isLetter = (c: string): boolean => /^[A-Za-z]$/.test(c);

export type RotorName = 'I' | 'II' | 'III' | 'IV' | 'V';
export const ROTOR_NAMES: RotorName[] = ['I', 'II', 'III', 'IV', 'V'];
export type Triple<T> = [T, T, T];
export type PlugPair = [string, string];

export interface RotorSpec {
  name: RotorName;
  /** Substitution as seen with ring setting A at position A. */
  wiring: string;
  /** Window letter at which this rotor's notch lets the pawl step its left neighbour. */
  notch: string;
  introduced: string;
}

/** Wirings per the original German documentation (Enigma I / M3). */
export const ROTORS: Record<RotorName, RotorSpec> = {
  I: { name: 'I', wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 'Q', introduced: '1930' },
  II: { name: 'II', wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 'E', introduced: '1930' },
  III: { name: 'III', wiring: 'BDFHJLCPRTXVZNYEIWGAKMOUSQ', notch: 'V', introduced: '1930' },
  IV: { name: 'IV', wiring: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', notch: 'J', introduced: '1938' },
  V: { name: 'V', wiring: 'VZBRGITYUPSDNHLXAWMJQOFECK', notch: 'Z', introduced: '1938' },
};

/** Umkehrwalze B — the standard Wehrmacht reflector from 1937. */
export const REFLECTOR_B = 'YRUHQSLDPXNGOKMIEBFZCWVJAT';
/** Eintrittswalze of the Enigma I is the identity (A→A …). */
export const ETW = ALPHABET;
export const MAX_PLUG_CABLES = 10;

const FWD: Record<RotorName, number[]> = {} as Record<RotorName, number[]>;
const BWD: Record<RotorName, number[]> = {} as Record<RotorName, number[]>;
for (const name of ROTOR_NAMES) {
  const f = [...ROTORS[name].wiring].map(toIndex);
  const b = new Array<number>(26);
  f.forEach((out, inp) => (b[out] = inp));
  FWD[name] = f;
  BWD[name] = b;
}
const UKW = [...REFLECTOR_B].map(toIndex);

/** Forward wiring table (core frame) – exported for 3D wire visualisation. */
export const rotorForward = (name: RotorName): number[] => FWD[name];
export const reflectorTable = (): number[] => UKW;

export interface EnigmaSettings {
  /** [left, middle, right] — Walzenlage */
  rotors: Triple<RotorName>;
  /** 0..25 — Ringstellung (0 = A / 01) */
  rings: Triple<number>;
  /** 0..25 — current window letters (Grundstellung at start) */
  positions: Triple<number>;
  /** Steckerverbindungen, max 10 pairs */
  plugboard: PlugPair[];
}

export const DEFAULT_SETTINGS: EnigmaSettings = {
  rotors: ['I', 'II', 'III'],
  rings: [0, 0, 0],
  positions: [0, 0, 0],
  plugboard: [],
};

export function plugMap(pairs: PlugPair[]): number[] {
  const m = Array.from({ length: 26 }, (_, i) => i);
  for (const [a, b] of pairs) {
    const ia = toIndex(a);
    const ib = toIndex(b);
    m[ia] = ib;
    m[ib] = ia;
  }
  return m;
}

export function validatePlugboard(pairs: PlugPair[]): string | null {
  if (pairs.length > MAX_PLUG_CABLES) return 'tooMany';
  const seen = new Set<string>();
  for (const [a, b] of pairs) {
    if (a === b) return 'self';
    if (seen.has(a) || seen.has(b)) return 'duplicate';
    seen.add(a);
    seen.add(b);
  }
  return null;
}

export interface StepResult {
  positions: Triple<number>;
  /** which rotors moved [left, middle, right] */
  stepped: Triple<boolean>;
  /** true when the middle rotor stepped "on its own notch" (double-step anomaly) */
  doubleStep: boolean;
}

/**
 * Ratchet & pawl logic. Three pawls sit behind the rotors:
 *  - pawl 1 always pushes the right rotor;
 *  - pawl 2 drops into the right rotor's notch → pushes the middle rotor
 *    (and, resting on the right rotor's ring, also pushes the right rotor – harmless);
 *  - pawl 3 drops into the middle rotor's notch → pushes the left rotor AND the
 *    middle rotor itself (the double step).
 */
export function stepRotors(rotors: Triple<RotorName>, positions: Triple<number>): StepResult {
  const [l, m, r] = positions;
  const middleAtNotch = m === toIndex(ROTORS[rotors[1]].notch);
  const rightAtNotch = r === toIndex(ROTORS[rotors[2]].notch);
  const stepL = middleAtNotch;
  const stepM = middleAtNotch || rightAtNotch;
  return {
    positions: [stepL ? mod(l + 1) : l, stepM ? mod(m + 1) : m, mod(r + 1)],
    stepped: [stepL, stepM, true],
    doubleStep: middleAtNotch,
  };
}

function throughRotor(name: RotorName, c: number, pos: number, ring: number, forward: boolean): number {
  const shift = pos - ring;
  const x = mod(c + shift);
  const y = forward ? FWD[name][x] : BWD[name][x];
  return mod(y - shift);
}

export type Stage =
  | 'key' | 'plugIn' | 'etwIn'
  | 'R' | 'M' | 'L' | 'UKW' | 'Lb' | 'Mb' | 'Rb'
  | 'etwOut' | 'plugOut' | 'lamp';

export interface TraceStep {
  stage: Stage;
  /** letter carried by the current after this stage (machine frame) */
  letter: string;
  index: number;
  /** did this stage change the letter? */
  changed: boolean;
}

/** Encipher one letter with the given (already stepped) positions. */
export function encipherAt(s: EnigmaSettings, letter: string): { output: string; trace: TraceStep[] } {
  const pm = plugMap(s.plugboard);
  const [rl, rm, rr] = s.rotors;
  const [gl, gm, gr] = s.rings;
  const [pl, pmid, pr] = s.positions;
  const trace: TraceStep[] = [];
  let prev = toIndex(letter);
  const push = (stage: Stage, v: number) => {
    trace.push({ stage, letter: toLetter(v), index: v, changed: v !== prev });
    prev = v;
  };
  let c = toIndex(letter);
  push('key', c);
  c = pm[c]; push('plugIn', c);
  push('etwIn', c);
  c = throughRotor(rr, c, pr, gr, true); push('R', c);
  c = throughRotor(rm, c, pmid, gm, true); push('M', c);
  c = throughRotor(rl, c, pl, gl, true); push('L', c);
  c = UKW[c]; push('UKW', c);
  c = throughRotor(rl, c, pl, gl, false); push('Lb', c);
  c = throughRotor(rm, c, pmid, gm, false); push('Mb', c);
  c = throughRotor(rr, c, pr, gr, false); push('Rb', c);
  push('etwOut', c);
  c = pm[c]; push('plugOut', c);
  push('lamp', c);
  return { output: toLetter(c), trace };
}

export interface KeyPressResult {
  output: string;
  trace: TraceStep[];
  step: StepResult;
}

/** Full key press: rotors step first, then the current flows. */
export function pressKey(s: EnigmaSettings, letter: string): KeyPressResult {
  const step = stepRotors(s.rotors, s.positions);
  const { output, trace } = encipherAt({ ...s, positions: step.positions }, letter);
  return { output, trace, step };
}

/** Encrypt / decrypt a whole text (non-letters are skipped, as on the real machine). */
export function processText(s: EnigmaSettings, text: string): { output: string; positions: Triple<number> } {
  let positions = [...s.positions] as Triple<number>;
  let out = '';
  for (const ch of text.toUpperCase()) {
    if (!isLetter(ch)) continue;
    const r = pressKey({ ...s, positions }, ch);
    positions = r.step.positions;
    out += r.output;
  }
  return { output: out, positions };
}

export function formatGroups(text: string, size = 5): string {
  return (text.match(new RegExp(`.{1,${size}}`, 'g')) ?? []).join(' ');
}

export function caesar(text: string, shift: number): string {
  return [...text.toUpperCase()].map((ch) => (isLetter(ch) ? toLetter(toIndex(ch) + shift) : ch)).join('');
}

/** A random "Schlüsseltafel" line: 3-of-5 rotor order, rings, start, 10 cables. */
export function randomSettings(rng: () => number = Math.random): EnigmaSettings {
  const pool = [...ROTOR_NAMES];
  const rotors = [0, 1, 2].map(() => pool.splice(Math.floor(rng() * pool.length), 1)[0]) as Triple<RotorName>;
  const rand26 = () => Math.floor(rng() * 26);
  const letters = [...ALPHABET];
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  const plugboard: PlugPair[] = [];
  for (let i = 0; i < MAX_PLUG_CABLES; i++) {
    const pair = [letters[2 * i], letters[2 * i + 1]].sort() as PlugPair;
    plugboard.push(pair);
  }
  plugboard.sort((a, b) => a[0].localeCompare(b[0]));
  return {
    rotors,
    rings: [rand26(), rand26(), rand26()],
    positions: [rand26(), rand26(), rand26()],
    plugboard,
  };
}

export const ringLabel = (i: number, mode: 'alpha' | 'num' = 'alpha') =>
  mode === 'alpha' ? toLetter(i) : String(mod(i) + 1).padStart(2, '0');
