import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { M, WIRE_HUES } from './materials';
import { ROTOR, STEP } from './layout';
import { letterTexture } from './textures';
import { useEnigma, type Slot } from '../../store/useEnigma';
import { ROTORS, reflectorTable, ringLabel, rotorForward, toIndex, type RotorName } from '../../engine/enigmaEngine';

const ringPoint = (x: number, r: number, phi: number) => new THREE.Vector3(x, r * Math.cos(phi), r * Math.sin(phi));
const AXIS_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2));

const G = {
  body: new THREE.CylinderGeometry(ROTOR.bodyR, ROTOR.bodyR, 0.25, 52).rotateZ(-Math.PI / 2),
  ring: new THREE.CylinderGeometry(ROTOR.ringR, ROTOR.ringR, 0.11, 52, 1, true).rotateZ(-Math.PI / 2),
  hub: new THREE.CylinderGeometry(0.06, 0.06, 0.27, 20).rotateZ(-Math.PI / 2),
  face: new THREE.CylinderGeometry(0.24, 0.24, 0.006, 40).rotateZ(-Math.PI / 2),
  pin: new THREE.CylinderGeometry(0.011, 0.011, 0.03, 8),
  plate: new THREE.CylinderGeometry(0.017, 0.017, 0.006, 10),
  letter: new THREE.PlaneGeometry(0.068, 0.068),
  snapCylinder: new THREE.CylinderGeometry(0.31, 0.31, 0.24, 36).rotateZ(-Math.PI / 2),
  wheel: (() => {
    const teeth = 52;
    const s = new THREE.Shape();
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? ROTOR.wheelR : ROTOR.wheelR - 0.012;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, -0.02);
    g.rotateY(Math.PI / 2);
    return g;
  })(),
};

const SNAP_MAT = new THREE.MeshStandardMaterial({
  color: '#7ee0a6',
  emissive: '#38c977',
  emissiveIntensity: 1.8,
  transparent: true,
  opacity: 0.28,
  toneMapped: false,
});

function PinRing({ x, geom, material, radius = ROTOR.pinR }: { x: number; geom: THREE.BufferGeometry; material: THREE.Material; radius?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const one = new THREE.Vector3(1, 1, 1);
    for (let k = 0; k < 26; k++) {
      m.compose(ringPoint(x, radius, k * STEP), AXIS_Q, one);
      ref.current!.setMatrixAt(k, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [x, radius]);
  return <instancedMesh ref={ref} args={[geom, material, 26]} />;
}

function bezierSegments(pairs: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Color][], seg = 14) {
  const pos: number[] = [];
  const col: number[] = [];
  for (const [a, b, c, d, color] of pairs) {
    const pts = new THREE.CubicBezierCurve3(a, b, c, d).getPoints(seg);
    for (let i = 0; i < pts.length - 1; i++) {
      pos.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
      col.push(color.r, color.g, color.b, color.r, color.g, color.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const wireMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 });

function RotorMesh({
  name,
  ring,
  pos,
  labels,
  onTurn,
  onBodyClick,
}: {
  name: RotorName;
  ring: number;
  pos: number;
  labels: 'alpha' | 'num';
  onTurn?: (d: number, e: ThreeEvent<MouseEvent>) => void;
  onBodyClick?: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const ringGroup = useRef<THREE.Group>(null);
  const coreGroup = useRef<THREE.Group>(null);
  const st = useRef({ pos, ring, letterT: -pos * STEP, coreT: -(pos - ring) * STEP });

  useEffect(() => {
    const s = st.current;
    const dp = ((pos - s.pos + 39) % 26) - 13;
    const dr = ((ring - s.ring + 39) % 26) - 13;
    s.letterT -= dp * STEP;
    s.coreT += (-dp + dr) * STEP;
    s.pos = pos;
    s.ring = ring;
  }, [pos, ring]);

  useFrame((_, dt) => {
    if (!ringGroup.current || !coreGroup.current) return;
    ringGroup.current.rotation.x = THREE.MathUtils.damp(ringGroup.current.rotation.x, st.current.letterT, 16, dt);
    coreGroup.current.rotation.x = THREE.MathUtils.damp(coreGroup.current.rotation.x, st.current.coreT, 16, dt);
  });

  const wires = useMemo(() => {
    const f = rotorForward(name);
    const R = ROTOR.pinR;
    return bezierSegments(f.map((out, i) => {
      const a = i * STEP, b = out * STEP;
      return [ringPoint(0.125, R, a), ringPoint(0.04, R * 0.55, a), ringPoint(-0.04, R * 0.55, b), ringPoint(-0.125, R, b), WIRE_HUES(i)];
    }));
  }, [name]);

  const notchGeom = useMemo(() => {
    const phiG = toIndex(ROTORS[name].notch) * STEP - Math.PI / 2;
    const gap = 0.2;
    return new THREE.CylinderGeometry(0.3, 0.3, 0.028, 52, 1, false, phiG + gap / 2 - Math.PI / 2, Math.PI * 2 - gap).rotateZ(-Math.PI / 2);
  }, [name]);

  const letterTex = useMemo(
    () => Array.from({ length: 26 }, (_, k) =>
      letterTexture(ringLabel(k, labels), { fg: '#1b1814', bg: '#e6dbbd', scale: labels === 'alpha' ? 0.66 : 0.5, size: 96 })),
    [labels],
  );

  return (
    <group>
      <group ref={ringGroup}>
        <mesh geometry={G.ring} position={[0.025, 0, 0]} material={M.cream} />
        {letterTex.map((tex, k) => {
          const phi = k * STEP;
          return (
            <mesh key={k} geometry={G.letter} position={ringPoint(0.025, ROTOR.ringR + 0.001, phi)} rotation={[phi - Math.PI / 2, 0, 0]}>
              <meshStandardMaterial map={tex} roughness={0.55} />
            </mesh>
          );
        })}
        <mesh geometry={notchGeom} position={[-0.11, 0, 0]} material={M.steel} />
      </group>
      <group ref={coreGroup}>
        <mesh
          geometry={G.body}
          material={M.rotorBody}
          castShadow
          onClick={onBodyClick}
          onPointerOver={() => { if (onBodyClick) document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => (document.body.style.cursor = '')}
        />
        <mesh geometry={G.hub} material={M.brass} />
        <mesh geometry={G.face} position={[0.126, 0, 0]} material={M.bakelite} />
        <mesh geometry={G.face} position={[-0.126, 0, 0]} material={M.bakelite} />
        <PinRing x={0.14} geom={G.pin} material={M.brass} />
        <PinRing x={-0.13} geom={G.plate} material={M.brass} />
        <lineSegments geometry={wires} material={wireMat} />
        <mesh
          geometry={G.wheel}
          position={[0.105, 0, 0]}
          material={M.blackMetal}
          castShadow
          onClick={(e) => onTurn?.(1, e)}
          onContextMenu={(e) => onTurn?.(-1, e)}
          onPointerOver={() => (document.body.style.cursor = onTurn ? 'ns-resize' : 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}
        />
      </group>
    </group>
  );
}

function RotorSlot3D({ slot }: { slot: Slot }) {
  const name = useEnigma((s) => s.rotors[slot]);
  const ring = useEnigma((s) => s.rings[slot]);
  const pos = useEnigma((s) => s.positions[slot]);
  const labels = useEnigma((s) => s.labels);
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const removed = useEnigma((s) => s.assembly.removedSlots[slot]);
  const benchRotor = useEnigma((s) => s.assembly.selectedBenchRotor);
  const nudge = useEnigma((s) => s.nudgePosition);
  const installSlot = useEnigma((s) => s.installRotorSlot);
  const inspectPart = useEnigma((s) => s.inspectPart);

  const slotGroupRef = useRef<THREE.Group>(null);
  const axialOffset = (slot - 1) * 0.11 * explode;

  useFrame((_, dt) => {
    if (!slotGroupRef.current) return;
    slotGroupRef.current.position.x = THREE.MathUtils.damp(slotGroupRef.current.position.x, ROTOR.x[slot] + axialOffset, 12, dt);
  });

  return (
    <group ref={slotGroupRef} position={[ROTOR.x[slot], ROTOR.y, ROTOR.z]}>
      {!removed ? (
        <RotorMesh
          name={name}
          ring={ring}
          pos={pos}
          labels={labels}
          onTurn={(d, e) => {
            e.stopPropagation();
            e.nativeEvent.preventDefault?.();
            nudge(slot, d);
          }}
          onBodyClick={
            mode === 'teardown'
              ? (e) => {
                  e.stopPropagation();
                  inspectPart('rotor');
                }
              : undefined
          }
        />
      ) : (
        /* Glowing 3D Snap-Target on the vacant spindle slot */
        <group>
          <mesh
            geometry={G.snapCylinder}
            material={SNAP_MAT}
            onClick={(e) => {
              e.stopPropagation();
              installSlot(slot);
            }}
            onPointerOver={() => (document.body.style.cursor = 'pointer')}
            onPointerOut={() => (document.body.style.cursor = '')}
          />
          <Html center distanceFactor={6} style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded border border-emerald-400/60 bg-[#0a1412]/90 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
              + {benchRotor}
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

/** 3D Detached Rotor Workbench shown next to the wooden case in Teardown mode so users see Ringstellung shift live! */
function DetachedRotorBench() {
  const mode = useEnigma((s) => s.mode);
  const benchRotor = useEnigma((s) => s.assembly.selectedBenchRotor);
  const ring = useEnigma((s) => s.assembly.rotorRings[s.assembly.selectedBenchRotor]);
  const labels = useEnigma((s) => s.labels);
  const setBenchRing = useEnigma((s) => s.setBenchRotorRing);

  if (mode !== 'teardown') return null;

  return (
    <group position={[-2.28, 0.36, 0.25]} rotation={[0, 0.45, 0]}>
      {/* Wooden inspection stand */}
      <mesh position={[0, -0.31, 0]} material={M.wood} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.06, 0.78]} />
      </mesh>
      <mesh position={[0, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={M.steel}>
        <cylinderGeometry args={[0.026, 0.026, 0.54, 14]} />
      </mesh>
      <RotorMesh
        name={benchRotor}
        ring={ring}
        pos={ring}
        labels={labels}
        onTurn={(d, e) => {
          e.stopPropagation();
          setBenchRing(benchRotor, ring + d);
        }}
      />
      <Html position={[0, 0.48, 0]} center distanceFactor={6.5} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-md border border-amber-400/40 bg-[#0b1017]/90 px-2 py-0.5 font-mono text-[10px] text-amber-200">
          Rotor {benchRotor} · Ring {ringLabel(ring, 'num')} ({ringLabel(ring)}) · Notch {ROTORS[benchRotor].notch}
        </div>
      </Html>
    </group>
  );
}

function Reflector() {
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const inspectPart = useEnigma((s) => s.inspectPart);
  const ref = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, ROTOR.reflectorX - explode * 0.22, 12, dt);
  });

  const arcs = useMemo(() => {
    const u = reflectorTable();
    const list: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Color][] = [];
    u.forEach((j, i) => {
      if (i > j) return;
      const a = i * STEP, b = j * STEP, R = ROTOR.pinR;
      list.push([ringPoint(0.05, R, a), ringPoint(0.09, R * 0.35, a), ringPoint(0.09, R * 0.35, b), ringPoint(0.05, R, b), WIRE_HUES(i * 3)]);
    });
    return bezierSegments(list);
  }, []);

  return (
    <group
      ref={ref}
      position={[ROTOR.reflectorX, ROTOR.y, ROTOR.z]}
      onClick={(e) => {
        if (mode !== 'teardown') return;
        e.stopPropagation();
        inspectPart('reflector');
      }}
      onPointerOver={() => { if (mode === 'teardown') document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      <mesh rotation={[0, 0, -Math.PI / 2]} material={M.rotorBody} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.09, 52]} />
      </mesh>
      <mesh rotation={[0, 0, -Math.PI / 2]} position={[-0.03, 0, 0]} material={M.steel}>
        <cylinderGeometry args={[0.31, 0.31, 0.02, 52]} />
      </mesh>
      <PinRing x={0.05} geom={G.plate} material={M.brass} />
      <lineSegments geometry={arcs} material={wireMat} />
    </group>
  );
}

function EntryWheel() {
  const x = ROTOR.etwX;
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const inspectPart = useEnigma((s) => s.inspectPart);
  const ref = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, x + explode * 0.22, 12, dt);
  });

  const bundle = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x + 0.05, ROTOR.y, ROTOR.z),
      new THREE.Vector3(x + 0.12, ROTOR.y - 0.1, ROTOR.z + 0.05),
      new THREE.Vector3(x + 0.1, 0.5, ROTOR.z + 0.25),
      new THREE.Vector3(x, 0.32, -0.3),
      new THREE.Vector3(0, 0.3, 0.6),
      new THREE.Vector3(0, 0.3, 1.32),
    ]);
    return new THREE.TubeGeometry(c, 80, 0.03, 10, false);
  }, [x]);

  return (
    <group>
      <group
        ref={ref}
        position={[x, ROTOR.y, ROTOR.z]}
        onClick={(e) => {
          if (mode !== 'teardown') return;
          e.stopPropagation();
          inspectPart('etw');
        }}
        onPointerOver={() => { if (mode === 'teardown') document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <mesh rotation={[0, 0, -Math.PI / 2]} material={M.rotorBody} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.07, 52]} />
        </mesh>
        <PinRing x={-0.037} geom={G.plate} material={M.brass} />
      </group>
      <mesh geometry={bundle} material={M.leather} visible={explode < 0.08} />
    </group>
  );
}

export function RotorUnit() {
  const explode = useEnigma((s) => s.explode);
  const unitRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!unitRef.current) return;
    unitRef.current.position.y = THREE.MathUtils.damp(unitRef.current.position.y, explode * 0.52, 10, dt);
  });

  return (
    <>
      <group ref={unitRef}>
        <mesh position={[(ROTOR.reflectorX + ROTOR.etwX) / 2, ROTOR.y, ROTOR.z]} rotation={[0, 0, -Math.PI / 2]} material={M.steel}>
          <cylinderGeometry args={[0.03, 0.03, ROTOR.etwX - ROTOR.reflectorX + 0.35 + explode * 0.45, 16]} />
        </mesh>
        {[ROTOR.reflectorX - 0.1, ROTOR.etwX + 0.08].map((x) => (
          <mesh key={x} position={[x, 0.64, ROTOR.z]} material={M.chassis} castShadow>
            <boxGeometry args={[0.03, 1.02, 0.55]} />
          </mesh>
        ))}
        <Reflector />
        {([0, 1, 2] as Slot[]).map((s) => <RotorSlot3D key={s} slot={s} />)}
        <EntryWheel />
      </group>
      <DetachedRotorBench />
    </>
  );
}
