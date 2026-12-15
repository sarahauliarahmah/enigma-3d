import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS, caesar, encipherAt, formatGroups, processText, ringLabel, stepRotors,
  type PlugPair,
} from '../../engine/enigmaEngine';
import { playMorse } from '../../audio/morse';
import { MISSION_KEY } from '../../i18n/educationData';
import { useT } from '../../i18n/strings';
import { useEnigma } from '../../store/useEnigma';
import { Panel } from './Panel';

function samePlugs(a: PlugPair[], b: PlugPair[]): boolean {
  if (a.length !== b.length) return false;
  const norm = (list: PlugPair[]) => list.map((p) => [...p].sort().join('')).sort().join(',');
  return norm(a) === norm(b);
}

export function EducationPanel() {
  const t = useT();
  const lang = useEnigma((s) => s.lang);
  const learn = useEnigma((s) => s.learn);
  const setLearn = useEnigma((s) => s.setLearn);
  const setCamera = useEnigma((s) => s.setCamera);
  const applySettings = useEnigma((s) => s.applySettings);
  const showToast = useEnigma((s) => s.showToast);

  const rotors = useEnigma((s) => s.rotors);
  const rings = useEnigma((s) => s.rings);
  const positions = useEnigma((s) => s.positions);
  const plugboard = useEnigma((s) => s.plugboard);
  const tapeIn = useEnigma((s) => s.tapeIn);
  const tapeOut = useEnigma((s) => s.tapeOut);
  const morse = useEnigma((s) => s.morse);
  const setMorse = useEnigma((s) => s.setMorse);

  const [caesarWord, setCaesarWord] = useState('AAAAA');
  const [caesarShift, setCaesarShift] = useState(3);
  const autoTimers = useRef<number[]>([]);
  const stopMorseRef = useRef<(() => void) | null>(null);

  const clearTimers = () => {
    autoTimers.current.forEach((id) => clearTimeout(id));
    autoTimers.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      stopMorseRef.current?.();
    };
  }, []);

  // Automatically move the 3D camera when switching chapters
  const goChapter = (ch: 1 | 2 | 3) => {
    clearTimers();
    setLearn({ chapter: ch });
    if (ch === 1) setCamera('rotor');
    if (ch === 2) setCamera('rotor');
    if (ch === 3) {
      applySettings(MISSION_KEY, true);
      setLearn({ chapter: 3, role: 'sender', senderPlain: '', senderCipher: '' });
      setCamera('full');
    }
  };

  // Helper to type a sequence of letters automatically onto the 3D Enigma keys
  const autoTypeOn3D = (word: string, onComplete?: () => void) => {
    clearTimers();
    const clean = word.toUpperCase().replace(/[^A-Z]/g, '');
    clean.split('').forEach((ch, idx) => {
      const tDown = window.setTimeout(() => {
        useEnigma.getState().pressKey(ch);
      }, idx * 420);
      const tUp = window.setTimeout(() => {
        useEnigma.getState().releaseKey();
        if (idx === clean.length - 1) onComplete?.();
      }, idx * 420 + 270);
      autoTimers.current.push(tDown, tUp);
    });
  };

  // Chapter 1 live comparison outputs
  const caesarOut = useMemo(() => caesar(caesarWord, caesarShift), [caesarWord, caesarShift]);
  const enigmaCompareOut = useMemo(() => processText(DEFAULT_SETTINGS, caesarWord).output, [caesarWord]);

  // Chapter 2 live verification checks against MISSION_KEY
  const checkRotors = rotors.join(',') === MISSION_KEY.rotors.join(',');
  const checkRings = rings.join(',') === MISSION_KEY.rings.join(',');
  const checkPos = positions.join(',') === MISSION_KEY.positions.join(',');
  const checkPlugs = samePlugs(plugboard, MISSION_KEY.plugboard);
  const allKeysReady = checkRotors && checkRings && checkPos && checkPlugs;

  // Chapter 3 reciprocal trace demonstration for the first character of the mission message
  const reciprocalDemo = useMemo(() => {
    const sampleChar = (learn.senderPlain[0] || 'S').toUpperCase();
    const stepped = stepRotors(MISSION_KEY.rotors, MISSION_KEY.positions).positions;
    const snap = { ...MISSION_KEY, positions: stepped };
    const enc = encipherAt(snap, sampleChar);
    const dec = encipherAt(snap, enc.output);
    const pickStages = ['key', 'plugIn', 'R', 'M', 'L', 'UKW', 'Lb', 'Mb', 'Rb', 'plugOut', 'lamp'] as const;
    return {
      plainChar: sampleChar,
      cipherChar: enc.output,
      encChain: pickStages.map((st) => enc.trace.find((x) => x.stage === st)!.letter),
      decChain: pickStages.map((st) => dec.trace.find((x) => x.stage === st)!.letter),
    };
  }, [learn.senderPlain]);

  const transmitToReceiver = () => {
    const ct = tapeOut || processText(MISSION_KEY, 'SERANGFAJAR').output;
    const pt = tapeIn || 'SERANGFAJAR';
    stopMorseRef.current?.();
    setLearn({ senderPlain: pt, senderCipher: ct, transmittedCipher: ct });
    setMorse({ playing: true, signal: false, charIndex: 0 });
    stopMorseRef.current = playMorse(
      formatGroups(ct, 5),
      {
        onSignal: (on) => setMorse({ signal: on }),
        onChar: (i) => setMorse({ charIndex: i }),
        onDone: () => {
          setMorse({ playing: false, signal: false, charIndex: -1 });
        },
      },
      22,
    );
  };

  const switchToReceiver = () => {
    clearTimers();
    stopMorseRef.current?.();
    const ct = learn.transmittedCipher || learn.senderCipher || processText(MISSION_KEY, 'SERANGFAJAR').output;
    const pt = learn.senderPlain || 'SERANGFAJAR';
    applySettings(MISSION_KEY, true);
    setLearn({ role: 'receiver', senderPlain: pt, senderCipher: ct, transmittedCipher: ct });
    setCamera('full');
  };

  const switchToSender = () => {
    clearTimers();
    stopMorseRef.current?.();
    applySettings(MISSION_KEY, true);
    setLearn({ role: 'sender', senderPlain: '', senderCipher: '' });
    setCamera('full');
  };

  const idMode = lang === 'id';

  return (
    <Panel id="panel-education" title={t('eduTitle')} subtitle={t('eduSub')} defaultOpen={true} className="max-h-full">
      {/* Chapter selector tabs */}
      <div className="seg mb-3 w-full">
        <button id="edu-ch-1" className="flex-1" data-active={learn.chapter === 1} onClick={() => goChapter(1)}>
          {t('ch1Tab')}
        </button>
        <button id="edu-ch-2" className="flex-1" data-active={learn.chapter === 2} onClick={() => goChapter(2)}>
          {t('ch2Tab')}
        </button>
        <button id="edu-ch-3" className="flex-1" data-active={learn.chapter === 3} onClick={() => goChapter(3)}>
          {t('ch3Tab')}
        </button>
      </div>

      {/* ==================== CHAPTER 1: CAESAR VS ENIGMA & REFLECTOR ==================== */}
      {learn.chapter === 1 && (
        <div className="space-y-3 text-[11.5px] leading-relaxed">
          <div className="rounded-xl border border-[var(--color-line)] bg-black/35 p-3">
            <h3 className="hud-title mb-1">
              {idMode ? '1. Caesar Cipher vs Polialfabetik Enigma' : '1. Caesar Cipher vs Enigma Polyalphabetic'}
            </h3>
            <p className="mb-2.5 text-slate-300">
              {idMode
                ? 'Caesar Cipher hanya menggeser huruf dengan angka tetap (A selalu menjadi D). Pada Enigma, tuas Ratchet memutar rotor kanan SEBELUM arus listrik mengalir setiap kali tombol ditekan—sehingga huruf yang sama menghasilkan lampu berbeda tiap ketikan!'
                : 'A Caesar cipher shifts every letter by a fixed offset (A always becomes D). On Enigma, the rear ratchet advances the right rotor BEFORE current flows on every single keystroke—so pressing the same key lights a new bulb every time!'}
            </p>

            <div className="mb-2 grid grid-cols-[1fr_92px] gap-2">
              <input
                id="caesar-input"
                type="text"
                maxLength={15}
                value={caesarWord}
                onChange={(e) => setCaesarWord(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                className="h-8 rounded-lg border border-[var(--color-line)] bg-black/50 px-2.5 font-mono text-[12px] tracking-widest text-[#f1e6c8]"
                placeholder="AAAAA"
              />
              <div className="flex items-center justify-between rounded-lg border border-[var(--color-line)] bg-black/50 px-2 text-[11px]">
                <span className="text-slate-400">+{caesarShift}</span>
                <input
                  type="range"
                  min={1}
                  max={25}
                  value={caesarShift}
                  onChange={(e) => setCaesarShift(Number(e.target.value))}
                  className="w-12 accent-[#d4a949]"
                />
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg bg-black/40 p-2.5 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Caesar (+{caesarShift}):</span>
                <span className="tracking-widest text-rose-300">{caesarOut || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Enigma (I-II-III):</span>
                <span className="font-semibold tracking-widest text-radar">{enigmaCompareOut || '—'}</span>
              </div>
            </div>

            <button
              id="btn-demo-aaaaa"
              className="btn btn-brass mt-2.5 h-8! w-full text-[11px]!"
              onClick={() => {
                applySettings(DEFAULT_SETTINGS, true);
                setCamera('full');
                autoTypeOn3D(caesarWord || 'AAAAA');
              }}
            >
              ▶ {idMode ? `Ketik "${caesarWord || 'AAAAA'}" Langsung di Mesin 3D` : `Type "${caesarWord || 'AAAAA'}" Live on 3D Machine`}
            </button>
          </div>

          <div className="rounded-xl border border-brass/35 bg-brass/10 p-3">
            <h3 className="hud-title mb-1">
              {idMode ? '2. Rahasia & Kelemahan Fatal Reflector (UKW-B)' : '2. The Reflector’s Secret & Fatal Flaw'}
            </h3>
            <p className="mb-2.5 text-slate-200">
              {idMode
                ? 'Reflector di ujung kiri menghubungkan 26 pin menjadi 13 pasang loop dan memantulkan arus kembali melewati 3 rotor. Hasilnya: mesin yang sama bisa mengenkripsi sekaligus mendekripsi, TETAPI sebuah huruf tidak pernah bisa terenkripsi menjadi dirinya sendiri (A ≠ A)!'
                : 'The left-end Reflector pairs 26 contacts into 13 wire loops, bouncing current back through all 3 rotors. This makes encryption and decryption identical—but means NO letter can ever encrypt to itself (A ≠ A), the fatal flaw exploited by Alan Turing at Bletchley Park!'}
            </p>
            <button
              id="btn-focus-reflector"
              className="btn h-7! w-full text-[11px]!"
              onClick={() => {
                useEnigma.setState({ xray: true });
                setCamera('rotor');
              }}
            >
              ◈ {idMode ? 'Zoom Kamera ke Reflector UKW-B (Mode X-Ray)' : 'Zoom Camera to Reflector UKW-B (X-Ray)'}
            </button>
          </div>

          <button className="btn btn-brass w-full" onClick={() => goChapter(2)}>
            {t('nextChapter')}
          </button>
        </div>
      )}

      {/* ==================== CHAPTER 2: 4 DAILY KEYS (SCHLÜSSELTAFEL) ==================== */}
      {learn.chapter === 2 && (
        <div className="space-y-3 text-[11.5px]">
          {/* Authentic Wehrmacht Schlüsseltafel Document */}
          <div className="paper p-3 text-[11.5px] leading-snug">
            <div className="flex items-center justify-between border-b border-[#2b241a]/25 pb-1 text-[10px] font-bold tracking-widest uppercase">
              <span>GEHEIM! · SCHLÜSSELTAFEL</span>
              <span>TAG: 15</span>
            </div>
            <div className="mt-2 space-y-1 font-mono text-[11px]">
              <div className="flex justify-between">
                <span>1. Walzenlage:</span>
                <strong>IV – II – V</strong>
              </div>
              <div className="flex justify-between">
                <span>2. Ringstellung:</span>
                <strong>07 (G) – 22 (V) – 12 (L)</strong>
              </div>
              <div className="flex justify-between">
                <span>3. Grundstellung:</span>
                <strong>B – L – A</strong>
              </div>
              <div className="flex justify-between">
                <span>4. Stecker:</span>
                <strong>AQ BJ CY EZ HN KM</strong>
              </div>
            </div>
          </div>

          <p className="text-slate-300">
            {idMode
              ? 'Setel keempat parameter di panel Lembar Kunci / langsung di mesin 3D sampai keempat indikator di bawah menyala hijau:'
              : 'Configure all 4 parameters using the Daily Key panel or directly on the 3D machine until all 4 checks turn green:'}
          </p>

          <div className="space-y-1.5">
            <CheckStep
              done={checkRotors}
              title={idMode ? '1. Urutan Rotor (Walzenlage): IV – II – V' : '1. Rotor Order (Walzenlage): IV – II – V'}
              current={`${rotors[0]} – ${rotors[1]} – ${rotors[2]}`}
              onFocus={() => setCamera('rotor')}
            />
            <CheckStep
              done={checkRings}
              title={idMode ? '2. Ring Setting (Ringstellung): 07·G – 22·V – 12·L' : '2. Ring Setting: 07·G – 22·V – 12·L'}
              current={rings.map((r) => `${ringLabel(r, 'num')}·${ringLabel(r)}`).join(' – ')}
              onFocus={() => setCamera('rotor')}
            />
            <CheckStep
              done={checkPos}
              title={idMode ? '3. Posisi Awal (Grundstellung): B – L – A' : '3. Start Position (Grundstellung): B – L – A'}
              current={positions.map((p) => ringLabel(p)).join(' – ')}
              onFocus={() => setCamera('rotor')}
            />
            <CheckStep
              done={checkPlugs}
              title={idMode ? '4. Plugboard: AQ BJ CY EZ HN KM' : '4. Plugboard: AQ BJ CY EZ HN KM'}
              current={plugboard.map((p) => p.join('')).join(' ') || '—'}
              onFocus={() => setCamera('plugboard')}
            />
          </div>

          <div className="flex gap-2">
            <button
              id="btn-apply-mission-key"
              className="btn flex-1 text-[11px]!"
              onClick={() => {
                applySettings(MISSION_KEY, true);
                showToast('toastMissionKey');
              }}
            >
              ⚡ {idMode ? 'Pasang Otomatis 4 Kunci' : 'Auto-Apply All 4 Keys'}
            </button>
            <button
              id="btn-to-ch3"
              className={`btn flex-1 text-[11px]! ${allKeysReady ? 'btn-brass' : ''}`}
              onClick={() => goChapter(3)}
            >
              {t('nextChapter')}
            </button>
          </div>
        </div>
      )}

      {/* ==================== CHAPTER 3: SENDER & RECEIVER SIMULATOR ==================== */}
      {learn.chapter === 3 && (
        <div className="space-y-3 text-[11.5px]">
          {/* Dual-Role Switcher */}
          <div className="seg w-full">
            <button
              id="role-sender"
              className="flex-1"
              data-active={learn.role === 'sender'}
              onClick={switchToSender}
            >
              📡 {idMode ? '1. Pengirim (Enkripsi)' : '1. Sender (Encrypt)'}
            </button>
            <button
              id="role-receiver"
              className="flex-1"
              data-active={learn.role === 'receiver'}
              onClick={switchToReceiver}
            >
              🎧 {idMode ? '2. Penerima (Dekripsi)' : '2. Receiver (Decrypt)'}
            </button>
          </div>

          {learn.role === 'sender' ? (
            <div className="space-y-2.5 rounded-xl border border-[var(--color-line)] bg-black/35 p-3">
              <div className="flex items-center justify-between">
                <span className="hud-title">{idMode ? 'Tim Pengirim (Pengetik & Pencatat)' : 'Sender Crew (Typist & Clerk)'}</span>
                <span className="rounded bg-brass/20 px-1.5 py-0.5 text-[10px] text-brass">IV-II-V · BLA</span>
              </div>
              <p className="text-slate-300">
                {idMode
                  ? 'Ketik pesan rahasia (misal SERANGFAJAR) di keyboard/tombol 3D, atau jalankan pengetikan otomatis, lalu pancarkan Ciphertext via radio Kode Morse:'
                  : 'Type a secret message (e.g. SERANGFAJAR) on your keyboard/3D keys, or run auto-typing, then broadcast the Ciphertext via Morse radio:'}
              </p>

              <div className="flex gap-1.5">
                <button
                  id="btn-autotype-sender"
                  className="btn flex-1 text-[11px]!"
                  onClick={() => {
                    applySettings(MISSION_KEY, true);
                    autoTypeOn3D('SERANGFAJAR');
                  }}
                >
                  ⌨ {idMode ? 'Ketik "SERANGFAJAR"' : 'Type "SERANGFAJAR"'}
                </button>
                <button
                  id="btn-transmit-radio"
                  className="btn btn-brass flex-1 text-[11px]!"
                  onClick={transmitToReceiver}
                >
                  ((•)) {idMode ? 'Kirim Morse' : 'Send Morse'}
                </button>
              </div>

              <div className="paper p-2.5 font-mono text-[11px]">
                <div className="text-[9px] uppercase opacity-65">{idMode ? 'Pesan Asli (Klartext)' : 'Plaintext'}</div>
                <div className="font-bold tracking-widest">{formatGroups(tapeIn || '—', 5)}</div>
                <div className="mt-1 text-[9px] uppercase opacity-65">{idMode ? 'Ciphertext Radio (Geheimtext)' : 'Ciphertext'}</div>
                <div className="font-bold tracking-widest text-[#7a2414]">{formatGroups(tapeOut || '—', 5)}</div>
              </div>

              {(learn.transmittedCipher || tapeOut) && (
                <button
                  id="btn-go-receiver"
                  className="btn btn-on w-full text-[11px]!"
                  onClick={switchToReceiver}
                >
                  {morse.playing ? '((•)) ' : '🎧 '}
                  {idMode ? 'Beralih ke Mesin Penerima untuk Mendekripsi →' : 'Switch to Receiver Machine to Decrypt →'}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-radar/35 bg-radar/5 p-3">
              <div className="flex items-center justify-between">
                <span className="hud-title text-radar!">{idMode ? 'Stasiun Penerima (Kunci Sama: BLA)' : 'Receiver Station (Same Key: BLA)'}</span>
                <span className="rounded bg-radar/20 px-1.5 py-0.5 text-[10px] text-radar">IV-II-V · BLA</span>
              </div>
              <p className="text-slate-300">
                {idMode
                  ? 'Mesin penerima telah disetel ke 4 Kunci Harian yang sama persis. Ketik Ciphertext yang diterima dari radio di bawah untuk memunculkan kembali pesan asli!'
                  : 'The receiver’s Enigma is set to the exact same 4 Daily Keys. Type the incoming radio Ciphertext below to watch the lamps reveal the original message!'}
              </p>

              <div className="rounded-lg border border-brass/30 bg-black/45 p-2.5 font-mono text-[11px]">
                <div className="text-[9px] uppercase text-slate-400">
                  {idMode ? 'Telegram Masuk (Ketik Huruf Ini):' : 'Incoming Radio Ciphertext (Type This):'}
                </div>
                <div id="receiver-incoming" className="mt-0.5 font-bold tracking-[0.18em] text-brass">
                  {formatGroups(learn.transmittedCipher, 5)}
                </div>
              </div>

              <button
                id="btn-autotype-receiver"
                className="btn btn-brass w-full text-[11px]!"
                onClick={() => {
                  const ct = learn.transmittedCipher;
                  applySettings(MISSION_KEY, true);
                  autoTypeOn3D(ct);
                }}
              >
                ▶ {idMode ? 'Ketik Ciphertext Langkah-demi-Langkah di Mesin 3D' : 'Auto-Type Ciphertext Step-by-Step on 3D Machine'}
              </button>

              <div className="paper p-2.5 font-mono text-[11px]">
                <div className="text-[9px] uppercase opacity-65">{idMode ? 'Diketik Penerima (Ciphertext)' : 'Typed Ciphertext'}</div>
                <div className="tracking-widest">{formatGroups(tapeIn || '—', 5)}</div>
                <div className="mt-1 text-[9px] uppercase opacity-65">{idMode ? 'Lampu Menyala (Pesan Asli Terbaca!)' : 'Lamp Output (Decrypted Plaintext!)'}</div>
                <div id="receiver-decrypted" className="text-[13px] font-bold tracking-widest text-[#14532d]">
                  {tapeOut || '—'}
                </div>
              </div>
            </div>
          )}

          {/* Visual Proof of Reciprocal Electrical Symmetry */}
          <div className="rounded-xl border border-[var(--color-line)] bg-black/40 p-2.5 text-[10.5px]">
            <div className="hud-label mb-1 text-brass!">
              {idMode
                ? `Mengapa Simetris? Jalur Kabel Bolak-Balik (${reciprocalDemo.plainChar} ↔ ${reciprocalDemo.cipherChar})`
                : `Why Reciprocal? Symmetric Wire Loop (${reciprocalDemo.plainChar} ↔ ${reciprocalDemo.cipherChar})`}
            </div>
            <div className="space-y-1 font-mono text-[10px]">
              <div className="truncate text-amber-200">
                Tx: {reciprocalDemo.encChain.join('→')}
              </div>
              <div className="truncate text-emerald-300">
                Rx: {reciprocalDemo.decChain.join('→')}
              </div>
            </div>
            <p className="mt-1 text-[10.5px] text-slate-400">
              {idMode
                ? 'Arus penerima menelusuri kabel fisik yang sama persis dari arah berlawanan karena Reflector membalikkan sirkuit secara resiprokal.'
                : 'The receiver’s current travels the exact same physical wire path in reverse thanks to the reciprocal Reflector loop.'}
            </p>
          </div>
        </div>
      )}
    </Panel>
  );
}

function CheckStep({
  done,
  title,
  current,
  onFocus,
}: {
  done: boolean;
  title: string;
  current: string;
  onFocus: () => void;
}) {
  return (
    <div
      onClick={onFocus}
      className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 transition-colors ${
        done ? 'border-radar/45 bg-radar/10' : 'border-white/10 bg-black/30 hover:bg-white/5'
      }`}
    >
      <div>
        <div className={`text-[11px] font-medium ${done ? 'text-radar' : 'text-slate-200'}`}>{title}</div>
        <div className="font-mono text-[10px] text-slate-400">Saat ini: {current}</div>
      </div>
      <span className={`text-[14px] font-bold ${done ? 'text-radar' : 'text-slate-600'}`}>
        {done ? '✓' : '○'}
      </span>
    </div>
  );
}
