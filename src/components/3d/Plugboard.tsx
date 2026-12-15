import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { CABLE_COLORS, M } from './materials';
import { FRONT_Z, KEY_ROWS, PLUG_Z, plugPos } from './layout';
import { labelTexture } from './textures';
import { useEnigma } from '../../store/useEnigma';
import type { PlugPair } from '../../engine/enigmaEngine';

const G = {
  hole: new THREE.CylinderGeometry(0.021, 0.021, 0.012, 14).rotateX(Math.PI / 2),
  bezel: new THREE.BoxGeometry(0.17, 0.085, 0.012),
  label: new THREE.PlaneGeometry(0.075, 0.05),
  hit: new THREE.BoxGeometry(0.26, 0.15, 0.06),
  plugBody: new THREE.CylinderGeometry(0.035, 0.04, 0.1, 18).rotateX(Math.PI / 2),
  plugBar: new THREE.BoxGeometry(0.14, 0.06, 0.04),
  prong: new THREE.CylinderGeometry(0.009, 0.009, 0.04, 8).rotateX(Math.PI / 2),
};

const pendingMat = new THREE.MeshStandardMaterial({ color: '#d6a640', emissive: '#d6a640', emissiveIntensity: 1.6, toneMapped: false, metalness: 0.6, roughness: 0.3 });
const usedMat = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.4, metalness: 0.3 });

const INTERNAL_G = {
  leaf: new THREE.BoxGeometry(0.018, 0.005, 0.085),
  shortBar: new THREE.BoxGeometry(0.095, 0.006, 0.016),
  insulator: new THREE.BoxGeometry(0.13, 0.032, 0.025),
};

function Socket({ letter }: { letter: string }) {
  const [x, y] = plugPos(letter);
  const pending = useEnigma((s) => s.pendingPlug === letter);
  const used = useEnigma((s) => s.plugboard.some((p) => p.includes(letter)));
  const toggle = useEnigma((s) => s.togglePlug);
  const shortBarRef = useRef<THREE.Mesh>(null);
  const topLeafRef = useRef<THREE.Mesh>(null);
  const tex = labelTexture(letter, 96, 64, '#e6dcc2', '#151413', 50);
  const onClick = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); toggle(letter); };

  useFrame((_, dt) => {
    if (!shortBarRef.current || !topLeafRef.current) return;
    // When empty, shorting bar rests closed against both contacts; when plugged, prong lifts leaf & breaks shorting bar
    const lift = used ? 0.016 : 0;
    shortBarRef.current.position.y = THREE.MathUtils.damp(shortBarRef.current.position.y, 0.008 + lift, 18, dt);
    topLeafRef.current.rotation.x = THREE.MathUtils.damp(topLeafRef.current.rotation.x, used ? 0.22 : 0, 18, dt);
  });

  return (
    <group position={[x, y, PLUG_Z]}>
      <mesh geometry={G.label} position={[0, 0.07, -0.004]}>
        <meshStandardMaterial map={tex} roughness={0.6} />
      </mesh>
      <mesh geometry={G.bezel} material={pending ? pendingMat : used ? usedMat : M.bakelite} />
      <mesh geometry={G.hole} position={[-0.04, 0, 0.004]} material={M.socket} />
      <mesh geometry={G.hole} position={[0.04, 0, 0.004]} material={M.socket} />
      {/* Internal socket mechanism (visible inside chassis / X-Ray mode): contacts + shorting bar */}
      <group position={[0, 0, -0.12]}>
        <mesh geometry={INTERNAL_G.insulator} position={[0, 0, -0.04]} material={M.bakelite} />
        {/* Left & right spring leaves */}
        <mesh ref={topLeafRef} geometry={INTERNAL_G.leaf} position={[-0.04, 0.004, 0]} material={M.brass} />
        <mesh geometry={INTERNAL_G.leaf} position={[0.04, 0.004, 0]} material={M.brass} />
        {/* Copper shorting bar: bridges the path when unplugged, lifted open when plug is inserted */}
        <mesh ref={shortBarRef} geometry={INTERNAL_G.shortBar} position={[0, 0.008, 0.022]} material={M.copper} />
      </group>
      {/* generous invisible click target */}
      <mesh geometry={G.hit} position={[0, 0.02, 0.02]} visible={false} onClick={onClick}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')} />
    </group>
  );
}

function PlugEnd({ letter }: { letter: string }) {
  const [x, y] = plugPos(letter);
  return (
    <group position={[x, y, PLUG_Z + 0.006]}>
      {/* double-pin Stecker: two prongs + bakelite body */}
      <mesh geometry={G.prong} position={[-0.04, 0, 0.0]} material={M.brass} />
      <mesh geometry={G.prong} position={[0.04, 0, 0.0]} material={M.brass} />
      <mesh geometry={G.plugBar} position={[0, 0, 0.035]} material={M.bakelite} castShadow />
      <mesh geometry={G.plugBody} position={[0, -0.005, 0.09]} material={M.bakelite} castShadow />
    </group>
  );
}

function Cable({ pair, index }: { pair: PlugPair; index: number }) {
  const geom = useMemo(() => {
    const [ax, ay] = plugPos(pair[0]);
    const [bx, by] = plugPos(pair[1]);
    const z0 = PLUG_Z + 0.14;
    const dist = Math.hypot(ax - bx, ay - by);
    const sag = Math.max(0.035, Math.min(ay, by) - 0.12 - dist * 0.12);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax, ay - 0.005, z0),
      new THREE.Vector3(ax, ay - 0.06, z0 + 0.1),
      new THREE.Vector3((ax + bx) / 2, sag, z0 + 0.22 + dist * 0.05),
      new THREE.Vector3(bx, by - 0.06, z0 + 0.1),
      new THREE.Vector3(bx, by - 0.005, z0),
    ]);
    return new THREE.TubeGeometry(curve, 64, 0.016, 10, false);
  }, [pair]);
  const color = CABLE_COLORS[index % CABLE_COLORS.length];
  return (
    <mesh geometry={geom} castShadow>
      <meshStandardMaterial color={color} roughness={0.75} metalness={0.05} />
    </mesh>
  );
}

/** Steckerbrett on the front face of the box. */
export function Plugboard() {
  const pairs = useEnigma((s) => s.plugboard);
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const inspectPart = useEnigma((s) => s.inspectPart);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!groupRef.current) return;
    groupRef.current.position.z = THREE.MathUtils.damp(groupRef.current.position.z, explode * 0.36, 10, dt);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        if (mode === 'teardown') {
          inspectPart('plugboard');
        }
        void e;
      }}
    >
      <mesh position={[0, 0.37, FRONT_Z + 0.012]} material={M.deck} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.56, 0.02]} />
      </mesh>
      {/* chrome frame screws */}
      {[-1.5, 1.5].map((x) => [0.13, 0.61].map((y) => (
        <mesh key={`${x}${y}`} position={[x, y, FRONT_Z + 0.024]} rotation={[Math.PI / 2, 0, 0]} material={M.chrome}>
          <cylinderGeometry args={[0.018, 0.018, 0.006, 12]} />
        </mesh>
      )))}
      {KEY_ROWS.join('').split('').map((l) => <Socket key={l} letter={l} />)}
      {pairs.map((p, i) => (
        <group key={p.join('')}>
          <PlugEnd letter={p[0]} />
          <PlugEnd letter={p[1]} />
          <Cable pair={p} index={i} />
        </group>
      ))}
    </group>
  );
}
