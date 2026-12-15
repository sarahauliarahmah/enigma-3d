import { create } from 'zustand';
import {
  DEFAULT_SETTINGS, MAX_PLUG_CABLES, pressKey as enginePress, randomSettings, mod,
  type EnigmaSettings, type PlugPair, type RotorName, type StepResult, type TraceStep, type Triple,
} from '../engine/enigmaEngine';
import { sound } from '../audio/soundEngine';
import type { StrKey } from '../i18n/strings';
import { PART_SPECS, type PartId } from '../i18n/educationData';

export type CameraPreset = 'full' | 'rotor' | 'keyboard' | 'plugboard' | 'ratchet';
export type Mode = 'play' | 'teardown' | 'learn';
export type Lang = 'id' | 'en';
export type Slot = 0 | 1 | 2;

export const SIGNAL_MAX_STEP = 14; // 15 circuit waypoints (0..14)

export interface SignalAnimState {
  active: boolean;
  playing: boolean;
  /** Continuous progress 0..14 across the 15 3D circuit nodes */
  progress: number;
  speed: number;
  autoOnXray: boolean;
}

export interface AssemblyState {
  rotorCoverRemoved: boolean;
  lampPanelRemoved: boolean;
  /** True when a spindle slot (Left, Middle, Right) currently has its rotor removed */
  removedSlots: Triple<boolean>;
  /** Rotor currently held on the detached workbench for inspection / Ringstellung adjustment / mounting */
  selectedBenchRotor: RotorName;
  /** Per-rotor ring setting (0..25) across all 5 historical rotors I..V */
  rotorRings: Record<RotorName, number>;
}

export interface LearnState {
  chapter: 1 | 2 | 3;
  role: 'sender' | 'receiver';
  senderPlain: string;
  senderCipher: string;
  transmittedCipher: string;
}

interface EnigmaState extends EnigmaSettings {
  lang: Lang;
  mode: Mode;
  tapeIn: string;
  tapeOut: string;
  pressedKey: string | null;
  litLamp: string | null;
  lastTrace: TraceStep[] | null;
  /** Snapshot of settings (including stepped positions) used when lastTrace was computed */
  lastTraceSnapshot: EnigmaSettings | null;
  lastStep: StepResult | null;
  pendingPlug: string | null;
  lidOpen: boolean;
  xray: boolean;
  muted: boolean;
  labels: 'alpha' | 'num';
  camera: { preset: CameraPreset; nonce: number };
  toast: { key: StrKey; id: number } | null;
  morse: { playing: boolean; signal: boolean; charIndex: number };

  // Stage 2: 3D slow-motion current flow + Teardown / Assembly / Inspect
  signal: SignalAnimState;
  explode: number; // 0..1
  assembly: AssemblyState;
  inspectedPart: PartId | null;

  // Stage 3: Guided story & dual-role Sender/Receiver state
  learn: LearnState;

  pressKey: (letter: string) => void;
  releaseKey: () => void;
  setRotor: (slot: Slot, name: RotorName) => void;
  setRing: (slot: Slot, v: number) => void;
  setPosition: (slot: Slot, v: number) => void;
  nudgePosition: (slot: Slot, d: number) => void;
  togglePlug: (letter: string) => void;
  clearPlugboard: () => void;
  applySettings: (s: EnigmaSettings, clearLog?: boolean) => void;

  toggleLang: () => void;
  setMode: (m: Mode) => void;
  toggleLid: () => void;
  toggleXray: () => void;
  toggleMute: () => void;
  toggleLabels: () => void;
  setCamera: (p: CameraPreset) => void;
  randomKey: () => void;
  resetSettings: () => void;
  clearTape: () => void;
  showToast: (key: StrKey) => void;
  setMorse: (m: Partial<EnigmaState['morse']>) => void;

  // Signal flow actions
  setSignal: (patch: Partial<SignalAnimState>) => void;
  stepSignal: (delta: number) => void;
  replaySignal: () => void;

  // Teardown & Assembly actions
  setExplode: (v: number) => void;
  toggleRotorCover: () => void;
  toggleLampPanel: () => void;
  removeRotorSlot: (slot: Slot) => void;
  installRotorSlot: (slot: Slot, rotor?: RotorName) => void;
  selectBenchRotor: (rotor: RotorName) => void;
  setBenchRotorRing: (rotor: RotorName, v: number) => void;
  reassembleAll: () => void;
  inspectPart: (part: PartId | null, moveCam?: boolean) => void;

  // Learn mode actions
  setLearn: (patch: Partial<LearnState>) => void;
}

const clone = (s: EnigmaSettings): EnigmaSettings => ({
  rotors: [...s.rotors] as Triple<RotorName>,
  rings: [...s.rings] as Triple<number>,
  positions: [...s.positions] as Triple<number>,
  plugboard: s.plugboard.map((p) => [...p] as PlugPair),
});

const defaultRotorRings = (): Record<RotorName, number> => ({
  I: 0, II: 0, III: 0, IV: 0, V: 0,
});

let toastId = 0;

export const useEnigma = create<EnigmaState>((set, get) => ({
  ...clone(DEFAULT_SETTINGS),
  lang: 'id',
  mode: 'play',
  tapeIn: '',
  tapeOut: '',
  pressedKey: null,
  litLamp: null,
  lastTrace: null,
  lastTraceSnapshot: null,
  lastStep: null,
  pendingPlug: null,
  lidOpen: true,
  xray: false,
  muted: false,
  labels: 'alpha',
  camera: { preset: 'full', nonce: 0 },
  toast: null,
  morse: { playing: false, signal: false, charIndex: -1 },

  signal: {
    active: false,
    playing: false,
    progress: 0,
    speed: 1,
    autoOnXray: true,
  },
  explode: 0,
  assembly: {
    rotorCoverRemoved: false,
    lampPanelRemoved: false,
    removedSlots: [false, false, false],
    selectedBenchRotor: 'IV',
    rotorRings: defaultRotorRings(),
  },
  inspectedPart: 'rotor',
  learn: {
    chapter: 1,
    role: 'sender',
    senderPlain: '',
    senderCipher: '',
    transmittedCipher: '',
  },

  pressKey: (letter) => {
    const s = get();
    if (s.pressedKey) return;
    // Cannot complete the rotor circuit if a rotor is physically removed from the spindle
    if (s.assembly.removedSlots.some(Boolean)) {
      sound.keyDown();
      set({ pressedKey: letter });
      return;
    }
    const r = enginePress(s, letter);
    sound.keyDown();
    const moved = r.step.stepped.filter(Boolean).length;
    sound.ratchet(moved);

    const snapshot: EnigmaSettings = {
      rotors: [...s.rotors] as Triple<RotorName>,
      rings: [...s.rings] as Triple<number>,
      positions: [...r.step.positions] as Triple<number>,
      plugboard: s.plugboard.map((p) => [...p] as PlugPair),
    };

    const startSlowMo = s.xray && s.signal.autoOnXray;
    const nextTapeIn = s.tapeIn + letter;
    const nextTapeOut = s.tapeOut + r.output;

    const learnPatch: Partial<LearnState> =
      s.mode === 'learn' && s.learn.chapter === 3 && s.learn.role === 'sender'
        ? { senderPlain: nextTapeIn, senderCipher: nextTapeOut }
        : {};

    set({
      positions: r.step.positions,
      pressedKey: letter,
      litLamp: r.output,
      lastTrace: r.trace,
      lastTraceSnapshot: snapshot,
      lastStep: r.step,
      tapeIn: nextTapeIn,
      tapeOut: nextTapeOut,
      signal: startSlowMo
        ? { ...s.signal, active: true, playing: true, progress: 0 }
        : { ...s.signal, active: s.xray ? true : s.signal.active, progress: SIGNAL_MAX_STEP, playing: false },
      learn: { ...s.learn, ...learnPatch },
    });
  },

  releaseKey: () => {
    if (!get().pressedKey) return;
    sound.keyUp();
    set({ pressedKey: null, litLamp: null });
  },

  setRotor: (slot, name) => {
    const s = get();
    const rotors = [...s.rotors] as Triple<RotorName>;
    const rings = [...s.rings] as Triple<number>;
    const other = rotors.indexOf(name);
    if (other !== -1 && other !== slot) {
      rotors[other] = rotors[slot];
      rings[other] = s.assembly.rotorRings[rotors[other]];
    }
    rotors[slot] = name;
    rings[slot] = s.assembly.rotorRings[name];
    sound.tick();
    set({ rotors, rings });
  },

  setRing: (slot, v) => {
    const s = get();
    const wrapped = mod(v);
    const rings = [...s.rings] as Triple<number>;
    rings[slot] = wrapped;
    const rotorName = s.rotors[slot];
    sound.detent();
    set({
      rings,
      assembly: {
        ...s.assembly,
        rotorRings: { ...s.assembly.rotorRings, [rotorName]: wrapped },
      },
    });
  },

  setPosition: (slot, v) => {
    const positions = [...get().positions] as Triple<number>;
    positions[slot] = mod(v);
    sound.detent();
    set({ positions });
  },

  nudgePosition: (slot, d) => get().setPosition(slot, get().positions[slot] + d),

  togglePlug: (letter) => {
    const { plugboard, pendingPlug } = get();
    const existing = plugboard.find((p) => p.includes(letter));
    if (existing) {
      sound.plug(false);
      set({ plugboard: plugboard.filter((p) => p !== existing), pendingPlug: null });
      return;
    }
    if (!pendingPlug) {
      if (plugboard.length >= MAX_PLUG_CABLES) { get().showToast('toastMaxCables'); return; }
      sound.tick();
      set({ pendingPlug: letter });
      return;
    }
    if (pendingPlug === letter) { set({ pendingPlug: null }); return; }
    sound.plug(true);
    const pair = [pendingPlug, letter].sort() as PlugPair;
    set({ plugboard: [...plugboard, pair].sort((a, b) => a[0].localeCompare(b[0])), pendingPlug: null });
  },

  clearPlugboard: () => { sound.plug(false); set({ plugboard: [], pendingPlug: null }); },

  applySettings: (target, clearLog = true) => {
    const s = get();
    const c = clone(target);
    const nextRotorRings = { ...s.assembly.rotorRings };
    c.rotors.forEach((r, idx) => { nextRotorRings[r] = c.rings[idx]; });
    sound.ratchet(3);
    set({
      ...c,
      pendingPlug: null,
      assembly: {
        ...s.assembly,
        removedSlots: [false, false, false],
        rotorRings: nextRotorRings,
      },
      ...(clearLog ? { tapeIn: '', tapeOut: '', lastTrace: null, lastTraceSnapshot: null, lastStep: null } : {}),
    });
  },

  toggleLang: () => set({ lang: get().lang === 'id' ? 'en' : 'id' }),

  setMode: (mode) => {
    const s = get();
    sound.tick();
    if (mode === 'play') {
      set({
        mode,
        explode: 0,
        assembly: { ...s.assembly, rotorCoverRemoved: false, lampPanelRemoved: false, removedSlots: [false, false, false] },
      });
    } else if (mode === 'teardown') {
      set({ mode, lidOpen: true, camera: { preset: 'full', nonce: s.camera.nonce + 1 } });
    } else {
      set({
        mode,
        explode: 0,
        lidOpen: true,
        assembly: { ...s.assembly, rotorCoverRemoved: false, lampPanelRemoved: false, removedSlots: [false, false, false] },
        camera: { preset: 'rotor', nonce: s.camera.nonce + 1 },
      });
    }
  },

  toggleLid: () => { sound.plug(!get().lidOpen); set({ lidOpen: !get().lidOpen }); },

  toggleXray: () => {
    const s = get();
    const next = !s.xray;
    sound.tick();
    set({
      xray: next,
      signal: next && s.lastTrace
        ? { ...s.signal, active: true, playing: true, progress: 0 }
        : { ...s.signal, active: next ? s.signal.active : false, playing: false },
    });
  },

  toggleMute: () => { const m = !get().muted; sound.setMuted(m); set({ muted: m }); },
  toggleLabels: () => set({ labels: get().labels === 'alpha' ? 'num' : 'alpha' }),
  setCamera: (preset) => set({ camera: { preset, nonce: get().camera.nonce + 1 } }),

  randomKey: () => {
    const rnd = randomSettings();
    get().applySettings(rnd, true);
    get().showToast('toastRandom');
  },

  resetSettings: () => {
    sound.tick();
    set({
      ...clone(DEFAULT_SETTINGS),
      pendingPlug: null,
      tapeIn: '',
      tapeOut: '',
      lastTrace: null,
      lastTraceSnapshot: null,
      lastStep: null,
      xray: false,
      lidOpen: true,
      explode: 0,
      signal: { active: false, playing: false, progress: 0, speed: 1, autoOnXray: true },
      assembly: {
        rotorCoverRemoved: false,
        lampPanelRemoved: false,
        removedSlots: [false, false, false],
        selectedBenchRotor: 'IV',
        rotorRings: defaultRotorRings(),
      },
    });
    get().showToast('toastReset');
  },

  clearTape: () => set({ tapeIn: '', tapeOut: '', lastTrace: null, lastTraceSnapshot: null, signal: { ...get().signal, active: false, playing: false, progress: 0 } }),
  showToast: (key) => set({ toast: { key, id: ++toastId } }),
  setMorse: (m) => set({ morse: { ...get().morse, ...m } }),

  setSignal: (patch) => set({ signal: { ...get().signal, ...patch } }),

  stepSignal: (delta) => {
    const s = get();
    if (!s.lastTrace) return;
    const base = Math.round(s.signal.progress);
    const next = Math.max(0, Math.min(SIGNAL_MAX_STEP, base + delta));
    sound.tick();
    set({
      xray: true,
      signal: { ...s.signal, active: true, playing: false, progress: next },
    });
  },

  replaySignal: () => {
    const s = get();
    if (!s.lastTrace) return;
    sound.tick();
    set({
      xray: true,
      signal: { ...s.signal, active: true, playing: true, progress: 0 },
    });
  },

  setExplode: (v) => set({ explode: Math.max(0, Math.min(1, v)), lidOpen: v > 0.03 ? true : get().lidOpen }),

  toggleRotorCover: () => {
    const s = get();
    sound.plug(!s.assembly.rotorCoverRemoved);
    set({
      lidOpen: true,
      assembly: { ...s.assembly, rotorCoverRemoved: !s.assembly.rotorCoverRemoved },
    });
  },

  toggleLampPanel: () => {
    const s = get();
    sound.plug(!s.assembly.lampPanelRemoved);
    set({
      assembly: { ...s.assembly, lampPanelRemoved: !s.assembly.lampPanelRemoved },
    });
  },

  removeRotorSlot: (slot) => {
    const s = get();
    const removedSlots = [...s.assembly.removedSlots] as Triple<boolean>;
    removedSlots[slot] = true;
    sound.plug(false);
    set({
      lidOpen: true,
      assembly: {
        ...s.assembly,
        rotorCoverRemoved: true,
        removedSlots,
        selectedBenchRotor: s.rotors[slot],
      },
      inspectedPart: 'rotor',
    });
  },

  installRotorSlot: (slot, rotor) => {
    const s = get();
    const chosen = rotor ?? s.assembly.selectedBenchRotor;
    const rotors = [...s.rotors] as Triple<RotorName>;
    const rings = [...s.rings] as Triple<number>;
    const removedSlots = [...s.assembly.removedSlots] as Triple<boolean>;

    // If chosen rotor is currently installed in another active slot, vacate or swap it cleanly
    const existingSlot = rotors.findIndex((r, idx) => r === chosen && idx !== slot) as -1 | Slot;
    if (existingSlot !== -1) {
      rotors[existingSlot] = rotors[slot];
      rings[existingSlot] = s.assembly.rotorRings[rotors[existingSlot]];
    }

    rotors[slot] = chosen;
    rings[slot] = s.assembly.rotorRings[chosen];
    removedSlots[slot] = false;
    sound.plug(true);

    // Pick a remaining unused rotor for the workbench selection
    const unused = (['I', 'II', 'III', 'IV', 'V'] as RotorName[]).find(
      (r) => !rotors.some((inst, idx) => inst === r && !removedSlots[idx]),
    ) ?? chosen;

    set({
      rotors,
      rings,
      assembly: {
        ...s.assembly,
        removedSlots,
        selectedBenchRotor: unused,
      },
    });
  },

  selectBenchRotor: (rotor) => {
    sound.tick();
    set({ assembly: { ...get().assembly, selectedBenchRotor: rotor }, inspectedPart: 'rotor' });
  },

  setBenchRotorRing: (rotor, v) => {
    const s = get();
    const wrapped = mod(v);
    const nextRotorRings = { ...s.assembly.rotorRings, [rotor]: wrapped };
    const rings = [...s.rings] as Triple<number>;
    s.rotors.forEach((r, idx) => {
      if (r === rotor) rings[idx] = wrapped;
    });
    sound.detent();
    set({
      rings,
      assembly: { ...s.assembly, rotorRings: nextRotorRings },
    });
  },

  reassembleAll: () => {
    const s = get();
    sound.plug(true);
    set({
      explode: 0,
      assembly: {
        ...s.assembly,
        rotorCoverRemoved: false,
        lampPanelRemoved: false,
        removedSlots: [false, false, false],
      },
    });
    get().showToast('toastAssembled');
  },

  inspectPart: (part, moveCam = false) => {
    const s = get();
    sound.tick();
    set({
      inspectedPart: part,
      ...(moveCam && part ? { camera: { preset: PART_SPECS[part].camera, nonce: s.camera.nonce + 1 } } : {}),
    });
  },

  setLearn: (patch) => set({ learn: { ...get().learn, ...patch } }),
}));
