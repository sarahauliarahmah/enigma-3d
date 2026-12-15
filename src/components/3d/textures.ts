import * as THREE from 'three';

/** Procedural canvas textures — no external assets or font downloads needed. */
const cache = new Map<string, THREE.CanvasTexture>();

interface LetterOpts {
  fg: string;
  bg: string;
  size?: number;
  font?: string;
  scale?: number;
  circle?: boolean;
  ring?: string;
}

export function letterTexture(text: string, o: LetterOpts): THREE.CanvasTexture {
  const key = `${text}|${o.fg}|${o.bg}|${o.font}|${o.scale}|${o.circle}|${o.ring}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const size = o.size ?? 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  if (o.circle) {
    g.fillStyle = o.bg;
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    g.fill();
    // subtle radial sheen for bakelite / glass
    const grad = g.createRadialGradient(size * 0.35, size * 0.3, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.10)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fill();
  } else {
    g.fillStyle = o.bg;
    g.fillRect(0, 0, size, size);
  }
  if (o.ring) {
    g.strokeStyle = o.ring;
    g.lineWidth = size * 0.04;
    g.beginPath();
    g.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = o.fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fs = Math.round(size * (o.scale ?? 0.62));
  g.font = o.font ?? `600 ${fs}px "IBM Plex Sans Condensed", "Arial Narrow", Arial, sans-serif`;
  g.fillText(text, size / 2, size / 2 + size * 0.03);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function woodTexture(seed = 1, base = '#5a3a1e'): THREE.CanvasTexture {
  const key = `wood${seed}${base}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const w = 512, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  let s = seed * 9301;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 140; i++) {
    const y0 = rnd() * h;
    const amp = 2 + rnd() * 10;
    const freq = 0.004 + rnd() * 0.012;
    const dark = rnd() > 0.5;
    g.strokeStyle = dark ? `rgba(30,16,6,${0.08 + rnd() * 0.18})` : `rgba(150,100,55,${0.05 + rnd() * 0.12})`;
    g.lineWidth = 0.6 + rnd() * 2.4;
    g.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = y0 + Math.sin(x * freq + i) * amp + Math.sin(x * freq * 3.1) * amp * 0.3;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  // knots
  for (let k = 0; k < 3; k++) {
    const cx = rnd() * w, cy = rnd() * h;
    for (let r = 4; r < 26; r += 3) {
      g.strokeStyle = `rgba(35,18,8,${0.25 - r / 140})`;
      g.beginPath();
      g.ellipse(cx, cy, r * 2.2, r * 0.7, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }
  // wear / scratches
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(0,0,0,${rnd() * 0.06})`;
    g.fillRect(rnd() * w, rnd() * h, rnd() * 30, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
}

/** Fine crinkle-paint noise for the black metal panels (used as roughness/bump). */
export function crinkleTexture(): THREE.CanvasTexture {
  const hit = cache.get('crinkle');
  if (hit) return hit;
  const n = 256;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  const img = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = 150 + Math.random() * 105;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  cache.set('crinkle', tex);
  return tex;
}

export function labelTexture(text: string, w = 512, h = 128, fg = '#d9cfb4', bg = '#151515', fontPx = 64): THREE.CanvasTexture {
  const key = `label|${text}|${w}|${h}|${fg}|${bg}|${fontPx}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `600 ${fontPx}px "IBM Plex Sans Condensed", "Arial Narrow", Arial, sans-serif`;
  g.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}
