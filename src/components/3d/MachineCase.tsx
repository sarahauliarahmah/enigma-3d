import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { M } from './materials';
import { BATTERY_POS, BOX, COVER_Y, DECK_Y, ROTOR } from './layout';
import { labelTexture } from './textures';
import { useEnigma } from '../../store/useEnigma';

const { w, d, h, t } = BOX;

const SNAP_MAT = new THREE.MeshStandardMaterial({
  color: '#7ee0a6',
  emissive: '#38c977',
  emissiveIntensity: 1.5,
  transparent: true,
  opacity: 0.25,
  toneMapped: false,
});

/** Wooden outer box, inner chassis, keyboard deck and rotor housing. */
export function Casing() {
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const inspectPart = useEnigma((s) => s.inspectPart);
  const boxRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!boxRef.current) return;
    boxRef.current.position.y = THREE.MathUtils.damp(boxRef.current.position.y, -explode * 0.22, 10, dt);
  });

  const onBoxClick = (e: ThreeEvent<MouseEvent>) => {
    if (mode !== 'teardown') return;
    e.stopPropagation();
    inspectPart('casing');
  };

  return (
    <group>
      <group ref={boxRef} onClick={onBoxClick}>
        {/* base board */}
        <mesh position={[0, 0.04, 0]} material={M.wood} castShadow receiveShadow>
          <boxGeometry args={[w, 0.08, d]} />
        </mesh>
        {/* walls */}
        <mesh position={[0, h / 2, -d / 2 + t / 2]} material={M.wood} castShadow receiveShadow>
          <boxGeometry args={[w, h, t]} />
        </mesh>
        <mesh position={[0, h / 2, d / 2 - t / 2]} material={M.wood} castShadow receiveShadow>
          <boxGeometry args={[w, h, t]} />
        </mesh>
        <mesh position={[-w / 2 + t / 2, h / 2, 0]} material={M.wood} castShadow receiveShadow>
          <boxGeometry args={[t, h, d - 2 * t]} />
        </mesh>
        <mesh position={[w / 2 - t / 2, h / 2, 0]} material={M.wood} castShadow receiveShadow>
          <boxGeometry args={[t, h, d - 2 * t]} />
        </mesh>
        {/* brass corner guards */}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.02), h - 0.06, sz * (d / 2 - 0.02)]} material={M.brass} castShadow>
              <boxGeometry args={[0.08, 0.1, 0.08]} />
            </mesh>
          )),
        )}
        {/* leather carrying straps on the sides */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * (w / 2 + 0.015), 0.62, 0]} material={M.leather} castShadow>
            <boxGeometry args={[0.03, 0.09, 0.9]} />
          </mesh>
        ))}
        {/* front lid latches */}
        {[-1.2, 1.2].map((x) => (
          <mesh key={x} position={[x, h - 0.08, d / 2 + 0.012]} material={M.chrome}>
            <boxGeometry args={[0.12, 0.08, 0.025]} />
          </mesh>
        ))}

        {/* inner chassis floor (black metal) */}
        <mesh position={[0, 0.13, 0]} material={M.chassis} receiveShadow>
          <boxGeometry args={[w - 2 * t, 0.02, d - 2 * t]} />
        </mesh>

        {/* keyboard / lamp deck */}
        <mesh position={[0, DECK_Y, 0.35]} material={M.deck} receiveShadow castShadow>
          <boxGeometry args={[w - 2 * t, 0.02, 1.94]} />
        </mesh>

        {/* rotor housing front face */}
        <mesh position={[-0.5, (DECK_Y + COVER_Y) / 2, -0.585]} material={M.deck} castShadow>
          <boxGeometry args={[2.24, COVER_Y - DECK_Y, 0.02]} />
        </mesh>

        {/* serial plate */}
        <mesh position={[-1.3, 0.811, 1.22]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.42, 0.1]} />
          <meshStandardMaterial map={labelTexture('ENIGMA  A 16081', 512, 120, '#d9c79a', '#1c1a17', 58)} metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      <RotorCover />
      <BatteryCompartment />
    </group>
  );
}

/** Inner cover plate with the 3 reading windows and thumb-wheel slots. */
function RotorCover() {
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const removed = useEnigma((s) => s.assembly.rotorCoverRemoved);
  const toggleCover = useEnigma((s) => s.toggleRotorCover);
  const inspectPart = useEnigma((s) => s.inspectPart);
  const coverRef = useRef<THREE.Group>(null);

  const geom = useMemo(() => {
    const x0 = -1.62, x1 = 0.62, z0 = 0.58, z1 = 1.32;
    const s = new THREE.Shape();
    s.moveTo(x0, z0); s.lineTo(x1, z0); s.lineTo(x1, z1); s.lineTo(x0, z1); s.lineTo(x0, z0);
    const rect = (ax: number, ay: number, bx: number, by: number) => {
      const p = new THREE.Path();
      p.moveTo(ax, ay); p.lineTo(ax, by); p.lineTo(bx, by); p.lineTo(bx, ay); p.lineTo(ax, ay);
      s.holes.push(p);
    };
    for (const X of ROTOR.x) {
      rect(X - 0.025, 0.885, X + 0.075, 1.015);
      rect(X + 0.083, 0.74, X + 0.127, 1.16);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  useFrame((_, dt) => {
    if (!coverRef.current) return;
    const targetY = removed ? 1.65 : explode * 1.22;
    coverRef.current.position.y = THREE.MathUtils.damp(coverRef.current.position.y, targetY, 10, dt);
    coverRef.current.visible = !removed || coverRef.current.position.y < 1.55;
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (mode !== 'teardown') return;
    e.stopPropagation();
    inspectPart('rotorCover');
  };

  return (
    <group>
      <group ref={coverRef} onClick={onClick}>
        <mesh geometry={geom} position={[0, COVER_Y, 0]} material={M.deck} castShadow receiveShadow />
        {ROTOR.x.map((X) => {
          const y = COVER_Y + 0.024;
          return (
            <group key={X}>
              <mesh position={[X + 0.025, y, -0.95 - 0.071]} material={M.chrome}><boxGeometry args={[0.12, 0.008, 0.012]} /></mesh>
              <mesh position={[X + 0.025, y, -0.95 + 0.071]} material={M.chrome}><boxGeometry args={[0.12, 0.008, 0.012]} /></mesh>
              <mesh position={[X - 0.031, y, -0.95]} material={M.chrome}><boxGeometry args={[0.012, 0.008, 0.15]} /></mesh>
              <mesh position={[X + 0.081, y, -0.95]} material={M.chrome}><boxGeometry args={[0.012, 0.008, 0.15]} /></mesh>
            </group>
          );
        })}
      </group>

      {/* Snap-target zone when Rotor Cover is removed in Teardown mode */}
      {mode === 'teardown' && removed && (
        <mesh
          position={[-0.5, COVER_Y + 0.01, -0.95]}
          material={SNAP_MAT}
          onClick={(e) => {
            e.stopPropagation();
            toggleCover();
          }}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <boxGeometry args={[2.22, 0.02, 0.72]} />
        </mesh>
      )}
    </group>
  );
}

function BatteryCompartment() {
  const [bx, by, bz] = BATTERY_POS;
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const inspectPart = useEnigma((s) => s.inspectPart);
  const batRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!batRef.current) return;
    batRef.current.position.y = THREE.MathUtils.damp(batRef.current.position.y, by + explode * 0.4, 10, dt);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (mode !== 'teardown') return;
    e.stopPropagation();
    inspectPart('battery');
  };

  return (
    <group>
      <mesh position={[1.12, DECK_Y - explode * 0.22, -0.95]} material={M.deck} receiveShadow>
        <boxGeometry args={[1.0, 0.02, 0.74]} />
      </mesh>
      <mesh position={[1.12, (DECK_Y + COVER_Y) / 2 - explode * 0.22, -0.585]} material={M.deck}>
        <boxGeometry args={[1.0, COVER_Y - DECK_Y, 0.02]} />
      </mesh>
      <mesh position={[0.63, (DECK_Y + COVER_Y) / 2 - explode * 0.22, -0.95]} material={M.deck}>
        <boxGeometry args={[0.02, COVER_Y - DECK_Y, 0.74]} />
      </mesh>
      {/* 4.5 V flat battery */}
      <group
        ref={batRef}
        position={[bx, by, bz]}
        onClick={onClick}
        onPointerOver={() => { if (mode === 'teardown') document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <mesh material={M.battery} castShadow>
          <boxGeometry args={[0.5, 0.26, 0.4]} />
        </mesh>
        <mesh position={[0, 0.0, 0.201]}>
          <planeGeometry args={[0.46, 0.2]} />
          <meshStandardMaterial map={labelTexture('4,5 V  PERTRIX', 512, 220, '#efe2bf', '#7a2b1d', 72)} roughness={0.6} />
        </mesh>
        <mesh position={[-0.1, 0.14, 0.05]} rotation={[0.3, 0, 0]} material={M.brass}>
          <boxGeometry args={[0.05, 0.01, 0.2]} />
        </mesh>
        <mesh position={[0.1, 0.14, 0.05]} rotation={[0.3, 0, 0]} material={M.brass}>
          <boxGeometry args={[0.04, 0.01, 0.26]} />
        </mesh>
        <mesh position={[0, 0.2, -0.05]} material={M.copper}>
          <boxGeometry args={[0.36, 0.015, 0.03]} />
        </mesh>
      </group>
    </group>
  );
}

/** Hinged wooden lid (clickable + rises at the top of exploded view). */
export function Lid() {
  const open = useEnigma((s) => s.lidOpen);
  const explode = useEnigma((s) => s.explode);
  const toggle = useEnigma((s) => s.toggleLid);
  const ref = useRef<THREE.Group>(null);
  const LH = 0.5;
  useFrame((_, dt) => {
    if (!ref.current) return;
    const targetRot = open ? -1.95 : 0;
    ref.current.rotation.x = THREE.MathUtils.damp(ref.current.rotation.x, targetRot, 4, dt);
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, h + explode * 1.45, 10, dt);
  });
  const onClick = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); toggle(); };
  return (
    <group ref={ref} position={[0, h, -d / 2]} rotation={[-1.95, 0, 0]}>
      <group position={[0, 0, d / 2]} onClick={onClick}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}>
        <mesh position={[0, LH - 0.025, 0]} material={M.woodLid} castShadow receiveShadow>
          <boxGeometry args={[w, 0.05, d]} />
        </mesh>
        <mesh position={[0, LH / 2, -d / 2 + t / 2]} material={M.woodLid} castShadow>
          <boxGeometry args={[w, LH, t]} />
        </mesh>
        <mesh position={[0, LH / 2, d / 2 - t / 2]} material={M.woodLid} castShadow>
          <boxGeometry args={[w, LH, t]} />
        </mesh>
        <mesh position={[-w / 2 + t / 2, LH / 2, 0]} material={M.woodLid} castShadow>
          <boxGeometry args={[t, LH, d - 2 * t]} />
        </mesh>
        <mesh position={[w / 2 - t / 2, LH / 2, 0]} material={M.woodLid} castShadow>
          <boxGeometry args={[t, LH, d - 2 * t]} />
        </mesh>
        <mesh position={[0.4, LH - 0.052, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.5, 0.9]} />
          <meshStandardMaterial map={labelTexture('Schlüsseltafel · Geheim!', 768, 460, '#2a241a', '#e3d7b6', 52)} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-1.05, LH - 0.07, 0.1]} material={M.blackMetal}>
          <boxGeometry args={[0.6, 0.04, 0.9]} />
        </mesh>
        <mesh position={[0, LH + 0.002, 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.8, 0.16]} />
          <meshStandardMaterial map={labelTexture('ENIGMA', 512, 100, '#2a1d0c', '#b98c3e', 70)} metalness={0.8} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}
