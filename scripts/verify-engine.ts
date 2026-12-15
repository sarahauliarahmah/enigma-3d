// Run with: node scripts/verify-engine.ts  (Node 22+ type stripping)
import {
  processText, stepRotors, toLetter, pressKey, DEFAULT_SETTINGS, plugMap,
  type EnigmaSettings, type Triple,
} from '../src/engine/enigmaEngine.ts';

let fail = 0;
const check = (name: string, got: string, want: string) => {
  const ok = got === want;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${got}, want ${want}`);
};
const pos = (p: Triple<number>) => p.map(toLetter).join('');

// 1. Classic vector: I-II-III, UKW-B, rings AAA, start AAA
check('AAAAA @AAA', processText(DEFAULT_SETTINGS, 'AAAAA').output, 'BDZGO');

// 2. Ring setting BBB
check('AAAAA rings BBB', processText({ ...DEFAULT_SETTINGS, rings: [1, 1, 1] }, 'AAAAA').output, 'EXTYX');

// 3. Double stepping: ADU → ADV → AEW → BFX → BFY
let p: Triple<number> = [0, 3, 20];
const seq: string[] = [];
for (let i = 0; i < 4; i++) { p = stepRotors(['I', 'II', 'III'], p).positions; seq.push(pos(p)); }
check('double-step', seq.join(','), 'ADV,AEW,BFX,BFY');

// 4. Reciprocity + never self-encrypts, with full key and plugboard
const s: EnigmaSettings = {
  rotors: ['IV', 'II', 'V'], rings: [6, 21, 11], positions: [1, 11, 0],
  plugboard: [['A', 'Q'], ['B', 'J'], ['C', 'Y'], ['D', 'H'], ['E', 'Z'], ['F', 'X'], ['G', 'L'], ['I', 'K'], ['M', 'R'], ['N', 'W']],
};
const plain = 'SERANGFAJARDIPANTAIUTARA';
const ct = processText(s, plain).output;
check('decrypt(encrypt(x))', processText(s, ct).output, plain);
let self = 0;
for (let i = 0; i < 2000; i++) {
  const r = pressKey({ ...s, positions: [i % 26, (i * 7) % 26, (i * 3) % 26] }, toLetter(i));
  if (r.output === toLetter(i)) self++;
}
check('no self-encryption', String(self), '0');
check('plugMap symmetric', String(plugMap(s.plugboard)[0]), String(16));

// 5. Operation Barbarossa (1941) message, Enigma I, UKW-B, II-IV-V, rings BUL, plugs AV BS CG DL FU HZ IN KM OW RX
const barbarossa: EnigmaSettings = {
  rotors: ['II', 'IV', 'V'], rings: [1, 20, 11], positions: [1, 11, 0], // message key BLA
  plugboard: [['A', 'V'], ['B', 'S'], ['C', 'G'], ['D', 'L'], ['F', 'U'], ['H', 'Z'], ['I', 'N'], ['K', 'M'], ['O', 'W'], ['R', 'X']],
};
check('Barbarossa 1941', processText(barbarossa, 'EDPUDNRGYSZRCXNUYTPOMRMBOFKTBZREZKMLXLVEFGUEYSIOZVEQMIKUBPMMYLKLTTDEISMDICAGYKUACTCDOMOHWXMUUIAUBSTSLRNBZSZWNRFXWFYSSXJZVIJHIDISHPRKLKAYUPADTXQSPINQMATLPIFSVKDASCTACDPBOPVHJK').output.slice(0, 25), 'AUFKLXABTEILUNGXVONXKURTI');

console.log(fail === 0 ? '\nAll engine checks passed.' : `\n${fail} check(s) failed.`);
process.exit(fail ? 1 : 0);
