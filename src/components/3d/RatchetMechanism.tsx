import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { M } from './materials';
import { ROTOR, STEP } from './layout';
import { useEnigma, type Slot } from '../../store/useEnigma';
import { ROTORS, toIndex } from '../../engine/enigmaEngine';
import type { PartId } from '../../i18n/educationData';

function makeRatchetGeometry(radius = 0.255, depth = 0.022) {
  const teeth = 26;
  const s = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.72) / teeth) * Math.PI * 2;
    const a2 = ((i + 1) / teeth) * Math.PI * 2;
    const rOuter = radius;
    const rInner = radius - 0.026;
    if (i === 0) s.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
    s.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
    s.lineTo(Math.cos(a2) * rInner, Math.sin(a2) * rInner);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

const RATCHET_GEOM = makeRatchetGeometry();

export function RatchetMechanism() {
  const pressedKey = useEnigma((s) => s.pressedKey);
  const positions = useEnigma((s) => s.positions);
  const rings = useEnigma((s) => s.rings);
  const rotors = useEnigma((s) => s.rotors);
  const lastStep = useEnigma((s) => s.lastStep);
  const explode = useEnigma((s) => s.explode);
  const mode = useEnigma((s) => s.mode);
  const removedSlots = useEnigma((s) => s.assembly.removedSlots);
  const inspectPart = useEnigma((s) => s.inspectPart);

  const mechGroupRef = useRef<THREE.Group>(null);
  const seesawRef = useRef<THREE.Group>(null);
  const pawlFrameRef = useRef<THREE.Group>(null);
  const ratchetRefs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const pawlRefs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const indexRefs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)];

  const rotTargets = useRef<[number, number, number]>([
    -(positions[0] - rings[0]) * STEP,
    -(positions[1] - rings[1]) * STEP,
    -(positions[2] - rings[2]) * STEP,
  ]);
  const prevPos = useRef<[number, number, number]>([...positions]);
  const prevRing = useRef<[number, number, number]>([...rings]);

  useEffect(() => {
    for (let i = 0; i < 3; i++) {
      const dp = ((positions[i] - prevPos.current[i] + 39) % 26) - 13;
      const dr = ((rings[i] - prevRing.current[i] + 39) % 26) - 13;
      rotTargets.current[i] += (-dp + dr) * STEP;
      prevPos.current[i] = positions[i];
      prevRing.current[i] = rings[i];
    }
  }, [positions, rings]);

  const engaged = useMemo<[boolean, boolean, boolean]>(() => {
    const midAtNotch = positions[1] === toIndex(ROTORS[rotors[1]].notch);
    const rightAtNotch = positions[2] === toIndex(ROTORS[rotors[2]].notch);
    return [midAtNotch, midAtNotch || rightAtNotch, true];
  }, [positions, rotors]);

  useFrame(({ clock }, dt) => {
    const down = pressedKey !== null;

    if (mechGroupRef.current) {
      mechGroupRef.current.position.y = THREE.MathUtils.damp(mechGroupRef.current.position.y, -explode * 0.12, 10, dt);
      mechGroupRef.current.position.z = THREE.MathUtils.damp(mechGroupRef.current.position.z, -explode * 0.18, 10, dt);
    }

    if (seesawRef.current) {
      const targetTilt = down ? -0.14 : 0;
      seesawRef.current.rotation.x = THREE.MathUtils.damp(seesawRef.current.rotation.x, targetTilt, 24, dt);
    }

    if (pawlFrameRef.current) {
      const swing = down ? 0.24 : 0;
      pawlFrameRef.current.rotation.x = THREE.MathUtils.damp(pawlFrameRef.current.rotation.x, swing, 24, dt);
    }

    for (let i = 0; i < 3; i++) {
      const rMesh = ratchetRefs[i].current;
      if (rMesh) {
        rMesh.rotation.x = THREE.MathUtils.damp(rMesh.rotation.x, rotTargets.current[i], 16, dt);
        rMesh.position.y = THREE.MathUtils.damp(rMesh.position.y, ROTOR.y + explode * 0.52, 10, dt);
        rMesh.position.x = THREE.MathUtils.damp(
          rMesh.position.x,
          ROTOR.x[i] - 0.138 + (i - 1) * 0.11 * explode,
          12,
          dt,
        );
      }
      const pGroup = pawlRefs[i].current;
      if (pGroup) {
        const wasStepped = down && lastStep ? lastStep.stepped[i] : engaged[i];
        const dropAngle = wasStepped ? 0.16 : -0.05;
        pGroup.rotation.x = THREE.MathUtils.damp(pGroup.rotation.x, dropAngle, 20, dt);
      }
      const idxGroup = indexRefs[i].current;
      if (idxGroup) {
        const steppedNow = down && lastStep?.stepped[i];
        const pulse = steppedNow ? Math.sin(clock.elapsedTime * 30) * 0.025 + 0.05 : 0;
        idxGroup.rotation.x = THREE.MathUtils.damp(idxGroup.rotation.x, pulse, 22, dt);
      }
    }
  });

  const handleInspect = (part: PartId) => (e: ThreeEvent<MouseEvent>) => {
    if (mode !== 'teardown') return;
    e.stopPropagation();
    inspectPart(part);
  };

  return (
    <group>
      {/* Ratchet Wheels follow their respective rotors */}
      {([0, 1, 2] as Slot[]).map((slot) => (
        <mesh
          key={slot}
          ref={ratchetRefs[slot]}
          visible={!removedSlots[slot]}
          geometry={RATCHET_GEOM}
          position={[ROTOR.x[slot] - 0.138, ROTOR.y, ROTOR.z]}
          material={M.brass}
          onClick={handleInspect('ratchet')}
        />
      ))}

      <group ref={mechGroupRef}>
        {/* 1. Actuator Bar (Seesaw frame beneath all 26 key stems) */}
        <group position={[0, 0.28, 0.35]} onClick={handleInspect('actuator')}>
          {[-1.35, 1.35].map((x) => (
            <mesh key={x} position={[x, -0.08, 0]} material={M.chassis}>
              <boxGeometry args={[0.04, 0.14, 0.08]} />
            </mesh>
          ))}
          <mesh rotation={[0, 0, Math.PI / 2]} material={M.steel}>
            <cylinderGeometry args={[0.014, 0.014, 2.78, 12]} />
          </mesh>

          <group ref={seesawRef}>
            {[0.07, 0.37, 0.67].map((zOff) => (
              <mesh key={zOff} position={[0, 0.05, zOff]} material={M.steel} castShadow>
                <boxGeometry args={[2.62, 0.018, 0.035]} />
              </mesh>
            ))}
            {[-1.28, 0.56].map((x) => (
              <mesh key={x} position={[x, 0.02, -0.22]} material={M.steel}>
                <boxGeometry args={[0.03, 0.028, 1.85]} />
              </mesh>
            ))}
            <mesh position={[-0.2, 0.22, -1.12]} rotation={[0.35, 0, 0]} material={M.brass}>
              <cylinderGeometry args={[0.012, 0.012, 0.48, 10]} />
            </mesh>
          </group>
        </group>

        {/* 2. Rear Pawl Carriage & 3 Stepping Pawls */}
        <group ref={pawlFrameRef} position={[0, 0.62, ROTOR.z - 0.3]} onClick={handleInspect('ratchet')}>
          <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={M.steel}>
            <cylinderGeometry args={[0.015, 0.015, 0.92, 12]} />
          </mesh>
          {([0, 1, 2] as Slot[]).map((slot) => {
            const x = ROTOR.x[slot] - 0.125;
            return (
              <group key={slot} ref={pawlRefs[slot]} position={[x, 0, 0]}>
                <mesh position={[0, 0.2, 0.06]} rotation={[0.24, 0, 0]} material={M.copper} castShadow>
                  <boxGeometry args={[0.024, 0.38, 0.026]} />
                </mesh>
                <mesh position={[0.012, 0.37, 0.12]} rotation={[0.6, 0, 0]} material={M.brass}>
                  <boxGeometry args={[0.045, 0.04, 0.055]} />
                </mesh>
                <mesh position={[0, 0.12, -0.025]} rotation={[0.1, 0, 0]} material={M.springSteel}>
                  <boxGeometry args={[0.012, 0.22, 0.004]} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* 3. Three Index Wheel Detent Levers (Rastenhebel) */}
        {([0, 1, 2] as Slot[]).map((slot) => {
          const x = ROTOR.x[slot] + 0.105;
          return (
            <group key={slot} ref={indexRefs[slot]} position={[x, 0.56, ROTOR.z - 0.26]} onClick={handleInspect('indexWheel')}>
              <mesh position={[0, -0.04, -0.03]} material={M.chassis}>
                <boxGeometry args={[0.04, 0.08, 0.06]} />
              </mesh>
              <mesh position={[0, 0.13, 0.03]} rotation={[0.22, 0, 0]} material={M.springSteel}>
                <boxGeometry args={[0.02, 0.28, 0.008]} />
              </mesh>
              <mesh position={[0, 0.26, 0.075]} rotation={[0, 0, Math.PI / 2]} material={M.brass}>
                <cylinderGeometry args={[0.022, 0.022, 0.026, 16]} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}
