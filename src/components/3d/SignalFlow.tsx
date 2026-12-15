import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  BATTERY_POS, LAMP_Y, PLUG_Z, ROTOR, STEP, keyPos, lampPos, plugPos,
} from './layout';
import { SIGNAL_MAX_STEP, useEnigma } from '../../store/useEnigma';
import type { EnigmaSettings, TraceStep } from '../../engine/enigmaEngine';
import { useT, type StrKey } from '../../i18n/strings';

interface SegmentSpec {
  points: THREE.Vector3[];
  labelKey: StrKey;
  fromLetter: string;
  toLetter: string;
  changed: boolean;
  isReturn: boolean;
}

const machineRingWorld = (x: number, r: number, idx: number, yOff = 0) => {
  const phi = idx * STEP;
  return new THREE.Vector3(x, ROTOR.y + yOff + r * Math.cos(phi), ROTOR.z + r * Math.sin(phi));
};

function plugCablePath(letterA: string, letterB: string, yOff = 0): THREE.Vector3[] {
  const [ax, ay] = plugPos(letterA);
  const [bx, by] = plugPos(letterB);
  if (letterA === letterB) {
    // Unplugged socket: current passes straight across the internal copper shorting bar
    return [
      new THREE.Vector3(ax - 0.04, ay + yOff, PLUG_Z - 0.13),
      new THREE.Vector3(ax, ay + 0.01 + yOff, PLUG_Z - 0.1),
      new THREE.Vector3(ax + 0.04, ay + yOff, PLUG_Z - 0.13),
    ];
  }
  const z0 = PLUG_Z + 0.14;
  const dist = Math.hypot(ax - bx, ay - by);
  const sag = Math.max(0.035, Math.min(ay, by) - 0.12 - dist * 0.12);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(ax, ay + yOff, PLUG_Z - 0.12),
    new THREE.Vector3(ax, ay - 0.005 + yOff, z0),
    new THREE.Vector3(ax, ay - 0.06 + yOff, z0 + 0.1),
    new THREE.Vector3((ax + bx) / 2, sag + yOff, z0 + 0.22 + dist * 0.05),
    new THREE.Vector3(bx, by - 0.06 + yOff, z0 + 0.1),
    new THREE.Vector3(bx, by - 0.005 + yOff, z0),
    new THREE.Vector3(bx, by + yOff, PLUG_Z - 0.12),
  ]);
  return curve.getPoints(18);
}

function rotorBezier(xCenter: number, idxIn: number, idxOut: number, forward: boolean, yOff = 0): THREE.Vector3[] {
  const R = ROTOR.pinR;
  const xIn = forward ? xCenter + 0.13 : xCenter - 0.13;
  const xC1 = forward ? xCenter + 0.04 : xCenter - 0.04;
  const xC2 = forward ? xCenter - 0.04 : xCenter + 0.04;
  const xOut = forward ? xCenter - 0.13 : xCenter + 0.13;
  const c = new THREE.CubicBezierCurve3(
    machineRingWorld(xIn, R, idxIn, yOff),
    machineRingWorld(xC1, R * 0.55, idxIn, yOff),
    machineRingWorld(xC2, R * 0.55, idxOut, yOff),
    machineRingWorld(xOut, R, idxOut, yOff),
  );
  return c.getPoints(14);
}

/** Builds all 14 continuous 3D electrical segments across the 15 circuit waypoints. */
function buildCircuitSegments(trace: TraceStep[], _snap: EnigmaSettings, explode: number): SegmentSpec[] {
  const get = (stage: TraceStep['stage']) => trace.find((t) => t.stage === stage)!;
  const tKey = get('key');
  const tPlugIn = get('plugIn');
  const tEtwIn = get('etwIn');
  const tR = get('R');
  const tM = get('M');
  const tL = get('L');
  const tUkw = get('UKW');
  const tLb = get('Lb');
  const tMb = get('Mb');
  const tRb = get('Rb');
  const tPlugOut = get('plugOut');
  const tLamp = get('lamp');

  // Layer vertical/axial offsets when exploded view slider > 0
  const yRotor = explode * 0.52;
  const yKey = explode * 0.22;
  const yLamp = explode * 0.85;
  const zPlug = explode * 0.36;

  const [kxIn, kzIn] = keyPos(tKey.letter);
  const [kxOut, kzOut] = keyPos(tLamp.letter);
  const [lxOut, lzOut] = lampPos(tLamp.letter);
  const [pxIn, pyIn] = plugPos(tKey.letter);
  const [pxIn2, pyIn2] = plugPos(tPlugIn.letter);
  const [pxOut1, pyOut1] = plugPos(tRb.letter);
  const [pxOut2, pyOut2] = plugPos(tPlugOut.letter);

  const batPlus = new THREE.Vector3(BATTERY_POS[0] - 0.1, BATTERY_POS[1] + 0.14, BATTERY_POS[2] + 0.05);
  const batMinus = new THREE.Vector3(BATTERY_POS[0] + 0.1, BATTERY_POS[1] + 0.14, BATTERY_POS[2] + 0.05);

  const swInBot = new THREE.Vector3(kxIn, 0.405 + yKey, kzIn - 0.025);
  const swInMid = new THREE.Vector3(kxIn, 0.447 + yKey, kzIn - 0.03);

  const swOutMid = new THREE.Vector3(kxOut, 0.447 + yKey, kzOut - 0.03);
  const swOutTop = new THREE.Vector3(kxOut, 0.465 + yKey, kzOut - 0.04);

  const bulbPos = new THREE.Vector3(lxOut, 0.865 + yLamp, lzOut);
  const lampWindowPos = new THREE.Vector3(lxOut, LAMP_Y + 0.015 + yLamp, lzOut);

  const plugInPts = plugCablePath(tKey.letter, tPlugIn.letter).map((p) => p.clone().add(new THREE.Vector3(0, 0, zPlug)));
  const plugOutPts = plugCablePath(tRb.letter, tPlugOut.letter).map((p) => p.clone().add(new THREE.Vector3(0, 0, zPlug)));

  const etwInPos = machineRingWorld(ROTOR.etwX - 0.035, ROTOR.pinR, tEtwIn.index, yRotor);
  const etwOutPos = machineRingWorld(ROTOR.etwX - 0.035, ROTOR.pinR, tRb.index, yRotor);

  const ukwArc = new THREE.CubicBezierCurve3(
    machineRingWorld(ROTOR.reflectorX + 0.05, ROTOR.pinR, tL.index, yRotor),
    machineRingWorld(ROTOR.reflectorX + 0.09, ROTOR.pinR * 0.35, tL.index, yRotor),
    machineRingWorld(ROTOR.reflectorX + 0.09, ROTOR.pinR * 0.35, tUkw.index, yRotor),
    machineRingWorld(ROTOR.reflectorX + 0.05, ROTOR.pinR, tUkw.index, yRotor),
  ).getPoints(14);

  return [
    // 0: Battery (+) → Pressed key bottom/middle switch tabs
    {
      points: [batPlus, new THREE.Vector3(BATTERY_POS[0] - 0.1, 0.41, 0.1), swInBot, swInMid],
      labelKey: 'stKey',
      fromLetter: tKey.letter,
      toLetter: tKey.letter,
      changed: false,
      isReturn: false,
    },
    // 1: Key switch middle tab → Plugboard entry (shorting bar or cable)
    {
      points: [swInMid, new THREE.Vector3(pxIn, pyIn, PLUG_Z - 0.15 + zPlug), ...plugInPts],
      labelKey: 'stPlugIn',
      fromLetter: tKey.letter,
      toLetter: tPlugIn.letter,
      changed: tPlugIn.changed,
      isReturn: false,
    },
    // 2: Plugboard entry → Input Wheel (ETW)
    {
      points: [
        new THREE.Vector3(pxIn2, pyIn2, PLUG_Z - 0.13 + zPlug),
        new THREE.Vector3(ROTOR.etwX + 0.08, 0.34, 0.3),
        new THREE.Vector3(ROTOR.etwX + 0.08, 0.55 + yRotor * 0.5, ROTOR.z + 0.18),
        etwInPos,
      ],
      labelKey: 'stEtw',
      fromLetter: tPlugIn.letter,
      toLetter: tEtwIn.letter,
      changed: false,
      isReturn: false,
    },
    // 3: ETW → Right Rotor forward
    {
      points: [etwInPos, ...rotorBezier(ROTOR.x[2], tEtwIn.index, tR.index, true, yRotor)],
      labelKey: 'stR',
      fromLetter: tEtwIn.letter,
      toLetter: tR.letter,
      changed: tR.changed,
      isReturn: false,
    },
    // 4: Right Rotor → Middle Rotor forward
    {
      points: [
        machineRingWorld(ROTOR.x[2] - 0.13, ROTOR.pinR, tR.index, yRotor),
        ...rotorBezier(ROTOR.x[1], tR.index, tM.index, true, yRotor),
      ],
      labelKey: 'stM',
      fromLetter: tR.letter,
      toLetter: tM.letter,
      changed: tM.changed,
      isReturn: false,
    },
    // 5: Middle Rotor → Left Rotor forward
    {
      points: [
        machineRingWorld(ROTOR.x[1] - 0.13, ROTOR.pinR, tM.index, yRotor),
        ...rotorBezier(ROTOR.x[0], tM.index, tL.index, true, yRotor),
      ],
      labelKey: 'stL',
      fromLetter: tM.letter,
      toLetter: tL.letter,
      changed: tL.changed,
      isReturn: false,
    },
    // 6: Left Rotor → Reflector (UKW-B) loop
    {
      points: [
        machineRingWorld(ROTOR.x[0] - 0.13, ROTOR.pinR, tL.index, yRotor),
        ...ukwArc,
      ],
      labelKey: 'stUKW',
      fromLetter: tL.letter,
      toLetter: tUkw.letter,
      changed: true,
      isReturn: false,
    },
    // 7: Reflector → Left Rotor return
    {
      points: [
        machineRingWorld(ROTOR.reflectorX + 0.05, ROTOR.pinR, tUkw.index, yRotor),
        ...rotorBezier(ROTOR.x[0], tUkw.index, tLb.index, false, yRotor),
      ],
      labelKey: 'stLb',
      fromLetter: tUkw.letter,
      toLetter: tLb.letter,
      changed: tLb.changed,
      isReturn: true,
    },
    // 8: Left Rotor → Middle Rotor return
    {
      points: [
        machineRingWorld(ROTOR.x[0] + 0.13, ROTOR.pinR, tLb.index, yRotor),
        ...rotorBezier(ROTOR.x[1], tLb.index, tMb.index, false, yRotor),
      ],
      labelKey: 'stMb',
      fromLetter: tLb.letter,
      toLetter: tMb.letter,
      changed: tMb.changed,
      isReturn: true,
    },
    // 9: Middle Rotor → Right Rotor return
    {
      points: [
        machineRingWorld(ROTOR.x[1] + 0.13, ROTOR.pinR, tMb.index, yRotor),
        ...rotorBezier(ROTOR.x[2], tMb.index, tRb.index, false, yRotor),
      ],
      labelKey: 'stRb',
      fromLetter: tMb.letter,
      toLetter: tRb.letter,
      changed: tRb.changed,
      isReturn: true,
    },
    // 10: Right Rotor → ETW out
    {
      points: [
        machineRingWorld(ROTOR.x[2] + 0.13, ROTOR.pinR, tRb.index, yRotor),
        etwOutPos,
      ],
      labelKey: 'stEtw',
      fromLetter: tRb.letter,
      toLetter: tRb.letter,
      changed: false,
      isReturn: true,
    },
    // 11: ETW out → Plugboard exit (shorting bar or cable)
    {
      points: [
        etwOutPos,
        new THREE.Vector3(ROTOR.etwX + 0.1, 0.52 + yRotor * 0.5, ROTOR.z + 0.2),
        new THREE.Vector3(ROTOR.etwX + 0.1, 0.31, 0.4),
        new THREE.Vector3(pxOut1, pyOut1, PLUG_Z - 0.14 + zPlug),
        ...plugOutPts,
      ],
      labelKey: 'stPlugOut',
      fromLetter: tRb.letter,
      toLetter: tPlugOut.letter,
      changed: tPlugOut.changed,
      isReturn: true,
    },
    // 12: Plugboard exit → New letter's Middle & Top switch tabs
    {
      points: [
        new THREE.Vector3(pxOut2, pyOut2, PLUG_Z - 0.13 + zPlug),
        new THREE.Vector3(kxOut, 0.36 + yKey * 0.5, kzOut + 0.12),
        swOutMid,
        swOutTop,
      ],
      labelKey: 'stLampSw',
      fromLetter: tPlugOut.letter,
      toLetter: tLamp.letter,
      changed: false,
      isReturn: true,
    },
    // 13: New letter's Top switch tab → Bulb filament → Brass plate → Battery (−)
    {
      points: [
        swOutTop,
        bulbPos,
        lampWindowPos,
        new THREE.Vector3(lxOut, 0.815 + yLamp * 0.6, lzOut),
        new THREE.Vector3(BATTERY_POS[0] + 0.1, 0.815, -0.35),
        batMinus,
      ],
      labelKey: 'stLamp',
      fromLetter: tLamp.letter,
      toLetter: tLamp.letter,
      changed: false,
      isReturn: true,
    },
  ];
}

function sampleSegment(pts: THREE.Vector3[], u: number): THREE.Vector3 {
  if (pts.length === 0) return new THREE.Vector3();
  if (pts.length === 1 || u <= 0) return pts[0].clone();
  if (u >= 1) return pts[pts.length - 1].clone();
  const scaled = u * (pts.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  return pts[idx].clone().lerp(pts[Math.min(pts.length - 1, idx + 1)], frac);
}

const OUT_MAT = new THREE.MeshStandardMaterial({
  color: '#ffbe42',
  emissive: '#ffa629',
  emissiveIntensity: 2.6,
  toneMapped: false,
});

const RET_MAT = new THREE.MeshStandardMaterial({
  color: '#6df7b8',
  emissive: '#3fe09c',
  emissiveIntensity: 2.6,
  toneMapped: false,
});

const DIM_MAT = new THREE.MeshStandardMaterial({
  color: '#5a6675',
  transparent: true,
  opacity: 0.22,
});

export function SignalFlow() {
  const t = useT();
  const xray = useEnigma((s) => s.xray);
  const trace = useEnigma((s) => s.lastTrace);
  const snapshot = useEnigma((s) => s.lastTraceSnapshot);
  const signal = useEnigma((s) => s.signal);
  const setSignal = useEnigma((s) => s.setSignal);
  const explode = useEnigma((s) => s.explode);

  const orbRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const segments = useMemo(() => {
    if (!trace || !snapshot) return null;
    return buildCircuitSegments(trace, snapshot, explode);
  }, [trace, snapshot, explode]);

  const tubeGeoms = useMemo(() => {
    if (!segments) return [];
    return segments.map((seg) => {
      const curve = new THREE.CatmullRomCurve3(seg.points);
      return new THREE.TubeGeometry(curve, 24, 0.0085, 8, false);
    });
  }, [segments]);

  useFrame((_, dt) => {
    if (!xray || !signal.active || !segments) return;
    let p = signal.progress;
    if (signal.playing) {
      p += dt * 1.65 * signal.speed;
      if (p >= SIGNAL_MAX_STEP) {
        p = SIGNAL_MAX_STEP;
        setSignal({ progress: p, playing: false });
      } else {
        useEnigma.setState((s) => ({ signal: { ...s.signal, progress: p } }));
      }
    }

    const segIdx = Math.min(segments.length - 1, Math.max(0, Math.floor(p)));
    const localU = p >= SIGNAL_MAX_STEP ? 1 : p - segIdx;
    const pos = sampleSegment(segments[segIdx].points, localU);
    if (orbRef.current) orbRef.current.position.copy(pos);
    if (lightRef.current) lightRef.current.position.copy(pos);
  });

  if (!xray || !signal.active || !segments) return null;

  const activeSegIdx = Math.min(segments.length - 1, Math.max(0, Math.floor(signal.progress - 0.0001)));
  const activeSeg = segments[activeSegIdx];
  const orbPos = sampleSegment(
    activeSeg.points,
    signal.progress >= SIGNAL_MAX_STEP ? 1 : signal.progress - Math.floor(signal.progress),
  );

  return (
    <group>
      {/* Illuminated circuit path tubes up to current progress, plus faint upcoming guide */}
      {segments.map((seg, idx) => {
        const reached = signal.progress >= idx + 0.02;
        return (
          <mesh
            key={idx}
            geometry={tubeGeoms[idx]}
            material={reached ? (seg.isReturn ? RET_MAT : OUT_MAT) : DIM_MAT}
          />
        );
      })}

      {/* Glowing electric pulse orb + floating 3D stage mutation badge */}
      <group ref={orbRef} position={orbPos}>
        <mesh>
          <sphereGeometry args={[0.032, 20, 20]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive={activeSeg.isReturn ? '#6df7b8' : '#ffb938'}
            emissiveIntensity={5}
            toneMapped={false}
          />
        </mesh>
        <Html center distanceFactor={5.5} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-md border border-amber-300/50 bg-[#0b1017]/92 px-2 py-0.5 font-mono text-[11px] text-[#f5ebd0] shadow-lg">
            <span className="text-amber-300">{t(activeSeg.labelKey)}</span>
            {': '}
            <strong>{activeSeg.fromLetter}</strong>
            {activeSeg.changed && (
              <>
                {' → '}
                <strong className="text-emerald-300">{activeSeg.toLetter}</strong>
              </>
            )}
          </div>
        </Html>
      </group>
      <pointLight
        ref={lightRef}
        position={orbPos}
        color={activeSeg.isReturn ? '#6df7b8' : '#ffb938'}
        intensity={1.4}
        distance={1.1}
        decay={2}
      />
    </group>
  );
}
