import type { EnigmaSettings } from '../engine/enigmaEngine';
import type { CameraPreset, Lang } from '../store/useEnigma';

export type PartId =
  | 'casing'
  | 'rotorCover'
  | 'battery'
  | 'keyboardSwitch'
  | 'lampboard'
  | 'rotor'
  | 'etw'
  | 'reflector'
  | 'plugboard'
  | 'actuator'
  | 'ratchet'
  | 'indexWheel';

export interface PartSpec {
  id: PartId;
  camera: CameraPreset;
  title: { id: string; en: string };
  german: string;
  material: { id: string; en: string };
  role: { id: string; en: string };
  detail: { id: string; en: string };
}

export const PART_SPECS: Record<PartId, PartSpec> = {
  casing: {
    id: 'casing',
    camera: 'full',
    title: { id: 'Kotak Kayu & Sasis Dalam', en: 'Wooden Case & Inner Chassis' },
    german: 'Holzgehäuse',
    material: { id: 'Kayu ek/mahoni tua, pelindung sudut kuningan, sabuk kulit', en: 'Seasoned oak/walnut, brass corner guards, leather strap' },
    role: { id: 'Pelindung lapangan portabel (34 × 28 × 15 cm, ~12 kg)', en: 'Portable field housing (34 × 28 × 15 cm, ~12 kg)' },
    detail: {
      id: 'Melindungi mekanisme presisi dari lumpur dan benturan di medan perang. Bagian balik tutup menyimpan kartu instruksi dan bohlam cadangan.',
      en: 'Shields the precision assembly in harsh field conditions. Inside the hinged lid sits the operating card and spare incandescent bulbs.',
    },
  },
  rotorCover: {
    id: 'rotorCover',
    camera: 'rotor',
    title: { id: 'Pelat Penutup Rotor & 3 Jendela Baca', en: 'Rotor Cover Plate & Reading Windows' },
    german: 'Walzendeckel',
    material: { id: 'Baja cat kerut hitam doff & bingkai jendela krom', en: 'Black crinkle-finish steel & chrome bezels' },
    role: { id: 'Menampilkan posisi huruf/angka 3 rotor (Grundstellung)', en: 'Displays the current 3-letter rotor position (Grundstellung)' },
    detail: {
      id: 'Tiga celah sempit di kanan tiap jendela memungkinkan jari operator memutar roda gerigi rotor tanpa membuka penutup dalam.',
      en: 'Three narrow slots next to each window allow the operator to thumb-turn the serrated rotor wheels while keeping the bay closed.',
    },
  },
  battery: {
    id: 'battery',
    camera: 'rotor',
    title: { id: 'Unit Baterai 4,5 Volt', en: '4.5-Volt Dry-Cell Battery' },
    german: 'Pertrix Trockenbatterie (4,5 V)',
    material: { id: 'Sel kering seng-karbon dengan strip kontak kuningan', en: 'Zinc-carbon dry cell with brass contact strips' },
    role: { id: 'Sumber arus searah (DC) tunggal untuk menyalakan lampu', en: 'Sole DC power source driving the cipher lamp circuit' },
    detail: {
      id: 'Penting: perputaran rotor Enigma 100% mekanis (tenaga jari)! Baterai hanya mengalirkan arus kecil untuk menyalakan satu bola lampu hasil enkripsi.',
      en: 'Crucial fact: rotor stepping is 100% mechanical (finger-powered)! The battery only supplies low voltage to light a single output bulb.',
    },
  },
  keyboardSwitch: {
    id: 'keyboardSwitch',
    camera: 'keyboard',
    title: { id: 'Tombol QWERTZ, Pegas & Saklar 3-Tab Tembaga', en: 'QWERTZ Key, Return Spring & 3-Tab Copper Switch' },
    german: 'Tastatur & Umschaltkontakt',
    material: { id: 'Tombol Bakelite berbingkai krom, pegas baja, 3 daun tembaga & ujung karet', en: 'Chrome-rimmed Bakelite cap, steel coil spring, 3 copper leaves & rubber tip' },
    role: { id: 'Saklar dua-arah (SPDT) yang memisahkan jalur kirim dan jalur lampu', en: 'Two-way SPDT leaf switch separating send path from return lamp path' },
    detail: {
      id: 'Saat diam: Tab Tengah menempel ke Tab Atas (menghubungkan plugboard ke bola lampu). Saat ditekan: ujung karet batang menekan Tab Tengah turun ke Tab Bawah (baterai +), memutus lampu huruf itu sendiri dan mengirim arus masuk ke sirkuit!',
      en: 'At rest: Middle Tab touches Top Tab (routing plugboard return to its bulb). When pressed: the stem pushes Middle Tab onto Bottom Tab (+4.5V battery), disconnecting its own bulb and injecting current into the plugboard!',
    },
  },
  lampboard: {
    id: 'lampboard',
    camera: 'full',
    title: { id: 'Lampboard & Pelat Kuningan Penghantar', en: 'Lampboard & Common Brass Return Plate' },
    german: 'Lampenfeld',
    material: { id: '26 bohlam pijar 3,5V, kaca stensil huruf, pelat kuningan umum', en: '26 incandescent 3.5V bulbs, stencilled discs, common brass return plate' },
    role: { id: 'Menampilkan huruf hasil enkripsi/dekripsi selama tombol ditahan', en: 'Glows with the enciphered/deciphered letter while a key is held' },
    detail: {
      id: 'Arus yang keluar dari plugboard naik melewati Tab Tengah & Tab Atas saklar huruf tujuan, menyalakan filamen lampu, lalu kembali ke kutub negatif baterai lewat pelat kuningan.',
      en: 'Current returning from the plugboard passes through the target key’s Middle & Top switch tabs, heats the bulb filament, and returns to battery (−) via the common brass plate.',
    },
  },
  rotor: {
    id: 'rotor',
    camera: 'rotor',
    title: { id: 'Unit Rotor (Walzen I–V)', en: 'Scrambler Rotors (Walzen I–V)' },
    german: 'Chiffrierwalzen I–V',
    material: { id: 'Inti Ebonit/Bakelite, 26 pin pegas kuningan, 26 pelat kontak, cincin takik baja', en: 'Ebonite/Bakelite core, 26 spring-loaded brass pins, 26 flat contacts, steel notch ring' },
    role: { id: 'Substitusi polialfabetik yang bergeser tiap ketikan (17.576 posisi untuk 3 rotor)', en: 'Polyalphabetic wiring core that rotates on every keystroke (17,576 orientations)' },
    detail: {
      id: '26 pin berpegas di sisi kanan menyentuh 26 pelat rata di sisi kiri. Di dalamnya terdapat 26 kabel berisolasi yang diacak. Cincin huruf luar (Ringstellung) dapat digeser relatif terhadap inti kabel sekaligus memindahkan posisi celah takik (notch).',
      en: '26 spring-loaded pins on the right press against 26 flat plates on the left, wired internally in a secret permutation. The outer alphabet tyre & notch ring rotate relative to the core via the Ring Setting (Ringstellung).',
    },
  },
  etw: {
    id: 'etw',
    camera: 'rotor',
    title: { id: 'Input Wheel (Eintrittswalze / ETW)', en: 'Entry Stator Wheel (Eintrittswalze / ETW)' },
    german: 'Eintrittswalze (ETW)',
    material: { id: 'Stator Bakelite diam dengan 26 pelat kontak kuningan', en: 'Stationary Bakelite stator disc with 26 brass contact plates' },
    role: { id: 'Jembatan transisi dari kabel diam (Plugboard) ke pin rotor kanan yang berputar', en: 'Stationary interface transferring current from the plugboard loom into the spinning right rotor' },
    detail: {
      id: 'Pada Enigma I militer Jerman, urutan ETW adalah identitas murni (A→1, B→2 ... Z→26), berbeda dari Enigma komersial yang memakai urutan QWERTZ — detail yang sempat membingungkan kriptanalis Sekutu hingga dipecahkan Marian Rejewski!',
      en: 'On military Enigma I, the ETW uses alphabetical order (A→1, B→2 … Z→26) rather than commercial QWERTZ order—a breakthrough deduction made by Polish mathematician Marian Rejewski!',
    },
  },
  reflector: {
    id: 'reflector',
    camera: 'rotor',
    title: { id: 'Reflector (Umkehrwalze UKW-B)', en: 'Reflector (Umkehrwalze UKW-B)' },
    german: 'Umkehrwalze B (UKW-B)',
    material: { id: 'Stator kiri dengan 13 pasang loop kabel internal tetap', en: 'Left-end stator containing 13 fixed internal wire loops' },
    role: { id: 'Membalikkan arus kembali melewati ketiga rotor melalui jalur berbeda', en: 'Redirects current back through all three rotors along a different contact pair' },
    detail: {
      id: 'Menjamin simetri resiprokal (Enkripsi = Dekripsi dengan setelan sama), tetapi menciptakan kelemahan fatal: sebuah huruf TIDAK PERNAH terenkripsi menjadi dirinya sendiri (A ≠ A).',
      en: 'Guarantees reciprocal symmetry (encryption and decryption are identical), at the cost of a fatal cryptographic flaw: no letter can EVER encrypt to itself.',
    },
  },
  plugboard: {
    id: 'plugboard',
    camera: 'plugboard',
    title: { id: 'Plugboard & Mekanisme Shorting Bar', en: 'Plugboard (Steckerbrett) & Shorting Bars' },
    german: 'Steckerbrett',
    material: { id: 'Panel depan 26 soket ganda, colokan pin ganda kuningan, daun kontak & shorting bar tembaga', en: '26 dual-jack sockets, twin-prong brass plugs, internal spring leaves & copper shorting bars' },
    role: { id: 'Menukar hingga 10 pasang huruf sebelum & sesudah unit rotor (>150 triliun kombinasi!)', en: 'Swaps up to 10 letter pairs before and after the rotors (>150 trillion combinations!)' },
    detail: {
      id: 'Saat soket kosong, batang tembaga pendek (shorting bar) menghubungkan jalur tombol langsung ke ETW. Saat colokan masuk, pin mendorong daun pegas sehingga shorting bar terangkat putus dan arus dialihkan lewat kabel ke huruf pasangan.',
      en: 'When a socket is empty, an internal copper shorting bar bridges keyboard and ETW directly. Inserting a plug lifts the spring leaf off the shorting bar, diverting current across the cross-wired cable to its partner socket.',
    },
  },
  actuator: {
    id: 'actuator',
    camera: 'ratchet',
    title: { id: 'Actuator Bar (Jungkat-Jungkit Bawah)', en: 'Seesaw Actuator Bar' },
    german: 'Schaltbügel',
    material: { id: 'Rangka ayun baja dengan batang pendorong kuningan', en: 'Pivoted steel rocker frame with brass push-link rod' },
    role: { id: 'Mengubah tekanan vertikal tombol mana pun menjadi dorongan putar rotor', en: 'Converts downward travel of any key stem into rear pawl propulsion' },
    detail: {
      id: 'Setiap batang tombol menghantam palang depan jungkat-jungkit terlebih dahulu (memutar rotor) sepersekian detik SEBELUM saklar listrik 3-tab tertutup.',
      en: 'Every descending key stem depresses this rocker frame FIRST—advancing the rotors a fraction of a second BEFORE the 3-tab electrical switch closes.',
    },
  },
  ratchet: {
    id: 'ratchet',
    camera: 'ratchet',
    title: { id: 'Mekanisme Ratchet & 3 Pawl (Double-Stepping)', en: 'Ratchet Gears & 3 Stepping Pawls' },
    german: 'Klinkenwerk & Sperrräder',
    material: { id: 'Roda gigi gergaji 26-gigi kuningan & 3 kuku pendorong (pawl) tembaga-baja', en: '26-tooth brass sawtooth ratchet wheels & 3 hardened copper-steel pawls' },
    role: { id: 'Memutar rotor kanan tiap ketikan & memicu rotor tengah/kiri lewat celah takik (notch)', en: 'Steps right rotor every keystroke and steps middle/left rotors only when a pawl drops into a notch' },
    detail: {
      id: 'Karena pawl ke-3 bertumpu di atas cincin takik rotor tengah sekaligus gigi ratchet rotor kiri, saat pawl jatuh ke takik rotor tengah ia mendorong rotor kiri SEKALIGUS mendorong rotor tengah maju lagi (anomali double-stepping asli Enigma!).',
      en: 'Because the left pawl rides on the middle rotor’s notch ring while overlapping its teeth, dropping into the middle rotor’s notch pushes the left rotor AND advances the middle rotor a second consecutive time (double-stepping).',
    },
  },
  indexWheel: {
    id: 'indexWheel',
    camera: 'ratchet',
    title: { id: '3 Tuas Penahan Index Wheel (Detent)', en: '3 Index Wheel Detent Levers' },
    german: 'Rastenhebel',
    material: { id: 'Lengan baja pegas dengan rol V kuningan', en: 'Spring-steel leaf arms with brass V-rollers' },
    role: { id: 'Mengunci posisi 26 gigi rotor agar 26 pin kontak listrik selalu sejajar sempurna', en: 'Snaps each rotor into exact 1/26th angular alignment so electrical pins never short or miss' },
    detail: {
      id: 'Memberikan rasa "klik" tegas saat operator memutar rotor dengan jari maupun setelah pawl melepaskan dorongannya.',
      en: 'Produces the crisp tactile click when thumb-turning rotors and holds each wheel rock-steady after the stepping pawls retract.',
    },
  },
};

/** Official daily mission key used in Chapter 2 & Chapter 3 interactive training. */
export const MISSION_KEY: EnigmaSettings = {
  rotors: ['IV', 'II', 'V'],
  rings: [6, 21, 11], // 07·G, 22·V, 12·L
  positions: [1, 11, 0], // B, L, A
  plugboard: [
    ['A', 'Q'],
    ['B', 'J'],
    ['C', 'Y'],
    ['E', 'Z'],
    ['H', 'N'],
    ['K', 'M'],
  ],
};

export function getPartText(id: PartId, lang: Lang) {
  const s = PART_SPECS[id];
  return {
    title: s.title[lang],
    german: s.german,
    material: s.material[lang],
    role: s.role[lang],
    detail: s.detail[lang],
    camera: s.camera,
  };
}
