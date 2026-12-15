import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { useEnigma, type CameraPreset } from '../../store/useEnigma';

export const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  full: { pos: [0.2, 4.3, 5.4], target: [0, 0.55, 0] },
  rotor: { pos: [1.15, 2.35, 0.65], target: [-0.2, 1.0, -0.95] },
  keyboard: { pos: [1.3, 1.45, 2.55], target: [0, 0.62, 0.72] },
  plugboard: { pos: [0.5, 0.75, 3.35], target: [0, 0.38, 1.4] },
  ratchet: { pos: [-1.4, 2.4, -3.4], target: [-0.1, 0.95, -0.95] },
};

type ControlsLike = { target: THREE.Vector3; update: () => void };

/** Smoothly flies the camera + orbit target to the selected preset using GSAP. */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as ControlsLike | null;
  const cam = useEnigma((s) => s.camera);

  useEffect(() => {
    if (!controls) return;
    const p = CAMERA_PRESETS[cam.preset];
    const tl = gsap.timeline({ defaults: { duration: 1.5, ease: 'power3.inOut' } });
    tl.to(camera.position, { x: p.pos[0], y: p.pos[1], z: p.pos[2] }, 0);
    tl.to(controls.target, { x: p.target[0], y: p.target[1], z: p.target[2], onUpdate: () => controls.update() }, 0);
    return () => { tl.kill(); };
  }, [cam.nonce, cam.preset, controls, camera]);

  return null;
}
