/**
 * layout.ts — single source of truth for the machine's geometry (units ≈ decimetres).
 * Real Enigma I: 34 × 28 × 15 cm  →  3.4 × 2.8 × ~1.5 units.
 */
export const BOX = { w: 3.4, d: 2.8, h: 1.05, t: 0.08 };
export const FRONT_Z = BOX.d / 2; // 1.4
export const DECK_Y = 0.8;

export const KEY_ROWS = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'] as const;

export function rowCol(letter: string): { row: number; col: number } {
  for (let r = 0; r < KEY_ROWS.length; r++) {
    const c = KEY_ROWS[r].indexOf(letter);
    if (c !== -1) return { row: r, col: c };
  }
  return { row: 0, col: 0 };
}

const rowX = (row: number, col: number, spacing: number) => (col - (KEY_ROWS[row].length - 1) / 2) * spacing;

export const KEY_Y = 1.0;
const KEY_Z = [0.42, 0.72, 1.02];
export function keyPos(letter: string): [number, number] {
  const { row, col } = rowCol(letter);
  return [rowX(row, col, 0.3), KEY_Z[row]];
}

export const LAMP_Y = 0.92;
const LAMP_Z = [-0.44, -0.18, 0.08];
export function lampPos(letter: string): [number, number] {
  const { row, col } = rowCol(letter);
  return [rowX(row, col, 0.3), LAMP_Z[row]];
}

const PLUG_Y = [0.53, 0.37, 0.21];
export const PLUG_Z = FRONT_Z + 0.03;
export function plugPos(letter: string): [number, number] {
  const { row, col } = rowCol(letter);
  return [rowX(row, col, 0.32), PLUG_Y[row]];
}

export const ROTOR = {
  y: 0.98,
  z: -0.95,
  x: [-0.52, -0.2, 0.12] as const, // left, middle, right
  reflectorX: -0.86,
  etwX: 0.44,
  ringR: 0.316,
  bodyR: 0.27,
  wheelR: 0.36,
  pinR: 0.19,
};
export const COVER_Y = 1.3;
export const STEP = (Math.PI * 2) / 26;

export const BATTERY_POS: [number, number, number] = [1.18, 0.94, -0.95];
