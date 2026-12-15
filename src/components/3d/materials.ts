import * as THREE from 'three';
import { crinkleTexture, woodTexture } from './textures';

/** Shared material singletons — one GPU program per look, toggled for X-ray. */
const wood = woodTexture(3, '#5b3a1f');
wood.repeat.set(1.5, 1);
const woodLid = woodTexture(7, '#4e3019');
const crinkle = crinkleTexture();

export const M = {
  wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.62, metalness: 0.02, color: '#c9a27a' }),
  woodLid: new THREE.MeshStandardMaterial({ map: woodLid, roughness: 0.6, metalness: 0.02, color: '#c49a72' }),
  deck: new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.78, metalness: 0.45, roughnessMap: crinkle, bumpMap: crinkle, bumpScale: 0.6 }),
  blackMetal: new THREE.MeshStandardMaterial({ color: '#1c1d20', roughness: 0.6, metalness: 0.55 }),
  chassis: new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.55, metalness: 0.7 }),
  rotorBody: new THREE.MeshStandardMaterial({ color: '#1a1714', roughness: 0.4, metalness: 0.15 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#dcdcdc', roughness: 0.16, metalness: 1 }),
  steel: new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: 0.35, metalness: 0.9 }),
  bakelite: new THREE.MeshStandardMaterial({ color: '#111010', roughness: 0.3, metalness: 0.08 }),
  brass: new THREE.MeshStandardMaterial({ color: '#b98c3e', roughness: 0.3, metalness: 1 }),
  copper: new THREE.MeshStandardMaterial({ color: '#c0703f', roughness: 0.28, metalness: 1 }),
  rubber: new THREE.MeshStandardMaterial({ color: '#2b1a12', roughness: 0.9, metalness: 0 }),
  cream: new THREE.MeshStandardMaterial({ color: '#e7dcc0', roughness: 0.5, metalness: 0.05 }),
  aluminium: new THREE.MeshStandardMaterial({ color: '#b9bcc0', roughness: 0.45, metalness: 0.85 }),
  socket: new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.8, metalness: 0.2 }),
  glass: new THREE.MeshStandardMaterial({ color: '#f4ecd2', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.35 }),
  leather: new THREE.MeshStandardMaterial({ color: '#3b2415', roughness: 0.85, metalness: 0 }),
  battery: new THREE.MeshStandardMaterial({ color: '#7a2b1d', roughness: 0.6, metalness: 0.1 }),
  springSteel: new THREE.MeshStandardMaterial({ color: '#8c8f93', roughness: 0.3, metalness: 1 }),
};

/** Materials that become see-through in X-ray mode. */
const SHELL: THREE.MeshStandardMaterial[] = [M.wood, M.woodLid, M.deck, M.rotorBody, M.chassis];

export function applyXray(on: boolean) {
  for (const m of SHELL) {
    m.transparent = on;
    m.opacity = on ? (m === M.rotorBody ? 0.18 : 0.1) : 1;
    m.depthWrite = !on;
    m.needsUpdate = true;
  }
}

export const CABLE_COLORS = ['#8b2f22', '#2f5d3a', '#1f3f66', '#8a6a1d', '#5b2f5f', '#7a3e16', '#264f55', '#6e1d1d', '#3d4a1f', '#49381f'];
export const WIRE_HUES = (i: number) => new THREE.Color().setHSL(((i * 0.618) % 1), 0.55, 0.55);
