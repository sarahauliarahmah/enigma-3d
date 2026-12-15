import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { M } from './materials';
import { KEY_ROWS, LAMP_Y, lampPos } from './layout';
import { letterTexture } from './textures';
import { SIGNAL_MAX_STEP, useEnigma } from '../../store/useEnigma';

const G = {
  window: new THREE.CircleGeometry(0.095, 40),
  bezel: new THREE.TorusGeometry(0.098, 0.008, 8, 40),
  bulb: new THREE.SphereGeometry(0.042, 20, 14),
  base: new THREE.CylinderGeometry(0.026, 0.026, 0.04, 14),
};

const WARM = new THREE.Color('#ffb347');
const SNAP_MAT = new THREE.MeshStandardMaterial({
  color: '#7ee0a6',
  emissive: '#38c977',
  emissiveIntensity: 1.4,
  transparent: true,
  opacity: 0.25,
  toneMapped: false,
});

function LampWindow({ letter }: { letter: string }) {
  const [x, z] = lampPos(letter);
  const lit = useEnigma((s) => {
    if (s.litLamp === letter) return true;
    const out = s.lastTrace?.[s.lastTrace.length - 1]?.letter;
    return Boolean(s.xray && s.signal.active && s.signal.progress >= SIGNAL_MAX_STEP - 0.8 && out === letter);
  });
  const tex = letterTexture(letter, { fg: '#d9cfae', bg: '#0b0b0b', circle: true, scale: 0.58 });
  const faceMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: WARM,
        emissiveIntensity: 0,
        roughness: 0.3,
        toneMapped: false,
      }),
    [tex],
  );

  useFrame((_, dt) => {
    faceMat.emissiveIntensity = THREE.MathUtils.damp(faceMat.emissiveIntensity, lit ? 4.2 : 0, lit ? 30 : 9, dt);
  });

  return (
    <group position={[x, 0, z]}>
      <mesh geometry={G.window} position={[0, LAMP_Y + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={faceMat} />
      <mesh geometry={G.bezel} position={[0, LAMP_Y + 0.002, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.blackMetal} />
    </group>
  );
}

function LampBulb({ letter }: { letter: string }) {
  const [x, z] = lampPos(letter);
  const lit = useEnigma((s) => {
    if (s.litLamp === letter) return true;
    const out = s.lastTrace?.[s.lastTrace.length - 1]?.letter;
    return Boolean(s.xray && s.signal.active && s.signal.progress >= SIGNAL_MAX_STEP - 0.8 && out === letter);
  });
  const bulbMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fff4d8',
        emissive: WARM,
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.6,
        roughness: 0.05,
        toneMapped: false,
      }),
    [],
  );

  useFrame((_, dt) => {
    bulbMat.emissiveIntensity = THREE.MathUtils.damp(bulbMat.emissiveIntensity, lit ? 6.5 : 0, lit ? 30 : 9, dt);
  });

  return (
    <group position={[x, 0, z]}>
      <mesh geometry={G.bulb} position={[0, 0.865, 0]} material={bulbMat} />
      <mesh geometry={G.base} position={[0, 0.83, 0]} material={M.brass} />
    </group>
  );
}

/** Lampboard separated into Top Stencil Cover Plate + Lower Bulb & Brass Plate layer for exploded/teardown views. */
export function Lampboard() {
  const lit = useEnigma((s) => {
    if (s.litLamp) return s.litLamp;
    if (s.xray && s.signal.active && s.signal.progress >= SIGNAL_MAX_STEP - 0.8) {
      return s.lastTrace?.[s.lastTrace.length - 1]?.letter ?? null;
    }
    return null;
  });
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const removed = useEnigma((s) => s.assembly.lampPanelRemoved);
  const toggleLampPanel = useEnigma((s) => s.toggleLampPanel);
  const inspectPart = useEnigma((s) => s.inspectPart);

  const coverRef = useRef<THREE.Group>(null);
  const bulbLayerRef = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);

  useFrame((_, dt) => {
    const coverTargetY = removed ? 1.5 : explode * 1.02;
    const bulbTargetY = explode * 0.76;
    if (coverRef.current) {
      coverRef.current.position.y = THREE.MathUtils.damp(coverRef.current.position.y, coverTargetY, 10, dt);
      coverRef.current.visible = !removed || coverRef.current.position.y < 1.42;
    }
    if (bulbLayerRef.current) {
      bulbLayerRef.current.position.y = THREE.MathUtils.damp(bulbLayerRef.current.position.y, bulbTargetY, 10, dt);
    }
    if (light.current) {
      if (lit) {
        const [x, z] = lampPos(lit);
        light.current.position.set(x, LAMP_Y + 0.12 + bulbTargetY, z);
      }
      light.current.intensity = THREE.MathUtils.damp(light.current.intensity, lit ? 1.6 : 0, lit ? 30 : 9, dt);
    }
  });

  const onInspect = (e: ThreeEvent<MouseEvent>) => {
    if (mode !== 'teardown') return;
    e.stopPropagation();
    inspectPart('lampboard');
  };

  const letters = KEY_ROWS.join('').split('');

  return (
    <group onClick={onInspect}>
      {/* Layer A: Removable Lampboard Stencil Cover Plate */}
      <group ref={coverRef}>
        <mesh position={[0, LAMP_Y - 0.01, -0.18]} material={M.deck} castShadow receiveShadow>
          <boxGeometry args={[3.05, 0.02, 0.84]} />
        </mesh>
        {letters.map((l) => <LampWindow key={l} letter={l} />)}
      </group>

      {/* Snap-target highlight when Lampboard cover is detached in Teardown mode */}
      {mode === 'teardown' && removed && (
        <mesh
          position={[0, LAMP_Y + explode * 0.76, -0.18]}
          material={SNAP_MAT}
          onClick={(e) => {
            e.stopPropagation();
            toggleLampPanel();
          }}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <boxGeometry args={[3.06, 0.022, 0.85]} />
        </mesh>
      )}

      {/* Layer B: 26 Incandescent Bulbs & Common Brass Return Plate */}
      <group ref={bulbLayerRef}>
        <mesh position={[0, 0.815, -0.18]} material={M.brass}>
          <boxGeometry args={[2.85, 0.006, 0.78]} />
        </mesh>
        {letters.map((l) => <LampBulb key={l} letter={l} />)}
      </group>

      <pointLight ref={light} color="#ffb347" intensity={0} distance={1.4} decay={2} />
    </group>
  );
}
