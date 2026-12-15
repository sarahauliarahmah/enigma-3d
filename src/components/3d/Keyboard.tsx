import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { M } from './materials';
import { KEY_ROWS, KEY_Y, keyPos } from './layout';
import { letterTexture } from './textures';
import { useEnigma } from '../../store/useEnigma';

/** Helix curve for the key return springs. */
class Helix extends THREE.Curve<THREE.Vector3> {
  constructor(private r = 0.026, private turns = 7) { super(); }
  getPoint(t: number, target = new THREE.Vector3()) {
    const a = t * this.turns * Math.PI * 2;
    return target.set(Math.cos(a) * this.r, t, Math.sin(a) * this.r);
  }
}

// Shared geometries (one GPU buffer for all 26 keys)
const G = {
  cap: new THREE.CylinderGeometry(0.1, 0.1, 0.045, 40),
  face: new THREE.CircleGeometry(0.09, 40),
  bezel: new THREE.TorusGeometry(0.102, 0.011, 10, 40),
  stem: new THREE.CylinderGeometry(0.012, 0.012, 0.52, 10),
  collar: new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16),
  spring: new THREE.TubeGeometry(new Helix(), 120, 0.0035, 6, false),
  block: new THREE.BoxGeometry(0.05, 0.08, 0.04),
  tabTop: new THREE.BoxGeometry(0.03, 0.005, 0.06),
  tabMid: new THREE.BoxGeometry(0.03, 0.005, 0.085),
  tabBot: new THREE.BoxGeometry(0.03, 0.005, 0.09),
  rubberTip: new THREE.BoxGeometry(0.03, 0.012, 0.02),
  bracket: new THREE.BoxGeometry(0.07, 0.008, 0.07),
};

const TRAVEL = 0.07;
const SPRING_BASE = 0.56;
const COLLAR_Y = 0.79;

function Key({ letter }: { letter: string }) {
  const [x, z] = keyPos(letter);
  const pressed = useEnigma((s) => s.pressedKey === letter);
  const press = useEnigma((s) => s.pressKey);
  const moving = useRef<THREE.Group>(null);
  const spring = useRef<THREE.Mesh>(null);
  const midTab = useRef<THREE.Group>(null);
  const tex = letterTexture(letter, { fg: '#ece4cf', bg: '#0e0e0e', circle: true, scale: 0.6 });

  useFrame((_, dt) => {
    if (!moving.current || !spring.current || !midTab.current) return;
    const y = THREE.MathUtils.damp(moving.current.position.y, pressed ? -TRAVEL : 0, 28, dt);
    moving.current.position.y = y;
    spring.current.scale.y = COLLAR_Y + y - SPRING_BASE;
    // stem pushes the rubber tip of the middle tab down onto the bottom tab
    const k = Math.min(1, Math.max(0, (-y - 0.03) / 0.04));
    midTab.current.rotation.x = k * 0.45;
  });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    press(letter);
  };

  return (
    <group position={[x, 0, z]}>
      <group ref={moving}>
        <group position={[0, KEY_Y, 0]} onPointerDown={onDown}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}>
          <mesh geometry={G.cap} material={M.bakelite} castShadow />
          <mesh geometry={G.face} position={[0, 0.0235, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <meshStandardMaterial map={tex} roughness={0.25} metalness={0.05} />
          </mesh>
          <mesh geometry={G.bezel} position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.chrome} />
        </group>
        {/* stem down through the deck */}
        <mesh geometry={G.stem} position={[0, KEY_Y - 0.28, 0]} material={M.chrome} />
        <mesh geometry={G.collar} position={[0, COLLAR_Y, 0]} material={M.steel} />
      </group>
      {/* return spring below the deck */}
      <mesh ref={spring} geometry={G.spring} position={[0, SPRING_BASE, 0]} scale={[1, COLLAR_Y - SPRING_BASE, 1]} material={M.springSteel} />
      <mesh geometry={G.bracket} position={[0, SPRING_BASE - 0.005, 0]} material={M.chassis} />
      {/* 3-tab switch: top → lamp, middle → plugboard, bottom → battery */}
      <group position={[0, 0, -0.09]}>
        <mesh geometry={G.block} position={[0, 0.43, 0]} material={M.bakelite} />
        <mesh geometry={G.tabTop} position={[0, 0.462, 0.05]} material={M.copper} />
        <group ref={midTab} position={[0, 0.447, 0.02]}>
          <mesh geometry={G.tabMid} position={[0, 0, 0.0425]} material={M.copper} />
          <mesh geometry={G.rubberTip} position={[0, 0.006, 0.075]} material={M.rubber} />
        </group>
        <mesh geometry={G.tabBot} position={[0, 0.405, 0.065]} material={M.copper} />
      </group>
    </group>
  );
}

export function Keyboard() {
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const inspectPart = useEnigma((s) => s.inspectPart);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!groupRef.current) return;
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, explode * 0.22, 10, dt);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        if (mode !== 'teardown') return;
        e.stopPropagation();
        inspectPart('keyboardSwitch');
      }}
    >
      {KEY_ROWS.join('').split('').map((l) => <Key key={l} letter={l} />)}
    </group>
  );
}
