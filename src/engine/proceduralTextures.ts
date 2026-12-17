import * as THREE from 'three';
import type { FloorMaterialId, WallMaterialId } from '../types/design';
import { FLOOR_MATERIALS, WALL_MATERIALS } from '../data/presets';

interface PBRTextureBundle {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const floorCache = new Map<string, PBRTextureBundle>();
const wallCache = new Map<string, PBRTextureBundle>();

function createNoiseSeed(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(tex: THREE.CanvasTexture, repeatX: number, repeatY: number, isColor = true) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function getFloorTextureBundle(id: FloorMaterialId): PBRTextureBundle {
  const cached = floorCache.get(id);
  if (cached) return cached;

  const meta = FLOOR_MATERIALS[id];
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = createNoiseSeed(id.length * 9137);
  ctx.fillStyle = meta.color;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  if (meta.pattern === 'wood_plank') {
    const rows = 8;
    const rowH = size / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * (size * 0.45);
      for (let p = -1; p <= 1; p++) {
        const x = offset + p * size;
        const shade = (rand() - 0.5) * 20;
        ctx.fillStyle = shade >= 0 ? `rgba(255,245,230,${shade / 260})` : `rgba(30,15,5,${-shade / 220})`;
        ctx.fillRect(x, y, size, rowH);

        // Wood grain streaks
        for (let g = 0; g < 18; g++) {
          const gy = y + rand() * rowH;
          ctx.strokeStyle =
            rand() > 0.5 ? 'rgba(60,35,18,0.085)' : 'rgba(255,240,220,0.06)';
          ctx.lineWidth = 1 + rand() * 1.5;
          ctx.beginPath();
          ctx.moveTo(x, gy);
          ctx.bezierCurveTo(
            x + size * 0.33,
            gy + (rand() - 0.5) * 4,
            x + size * 0.66,
            gy + (rand() - 0.5) * 4,
            x + size,
            gy
          );
          ctx.stroke();
        }
      }

      // Horizontal seam
      ctx.fillStyle = 'rgba(25,16,10,0.28)';
      ctx.fillRect(0, y, size, 1.5);
      bCtx.fillStyle = '#303030';
      bCtx.fillRect(0, y, size, 2);

      // Vertical seam
      const seamX = ((r * 173 + 90) % size);
      ctx.fillRect(seamX, y, 1.5, rowH);
      bCtx.fillRect(seamX, y, 2, rowH);
    }
  } else if (meta.pattern === 'marble') {
    // Subtle tile grid (2x2 large marble slabs)
    const tiles = 2;
    const step = size / tiles;
    for (let i = 0; i < 24; i++) {
      ctx.strokeStyle = `rgba(110, 112, 118, ${0.05 + rand() * 0.1})`;
      ctx.lineWidth = 0.8 + rand() * 2.4;
      ctx.beginPath();
      let x = rand() * size;
      let y = rand() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rand() - 0.35) * 140;
        y += (rand() - 0.35) * 140;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(130, 128, 122, 0.28)';
    ctx.lineWidth = 2;
    bCtx.strokeStyle = '#404040';
    bCtx.lineWidth = 2;
    for (let i = 0; i <= tiles; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(p, 0);
      bCtx.lineTo(p, size);
      bCtx.moveTo(0, p);
      bCtx.lineTo(size, p);
      bCtx.stroke();
    }
  } else if (meta.pattern === 'terrazzo') {
    const chips = ['#b8a996', '#8d7f6e', '#6f665d', '#f5f1e9', '#c29270', '#585c5e'];
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = chips[Math.floor(rand() * chips.length)];
      ctx.globalAlpha = 0.45 + rand() * 0.4;
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 2 + rand() * 7;
      ctx.beginPath();
      ctx.moveTo(cx + r, cy);
      for (let k = 1; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + rand() * 0.4;
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    // Microcement / plaster mottled texture
    for (let i = 0; i < 1200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 6 + rand() * 24;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bCtx.fillStyle = rand() > 0.5 ? 'rgba(155,155,155,0.08)' : 'rgba(105,105,105,0.08)';
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.6, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const bundle: PBRTextureBundle = {
    map: configureTexture(new THREE.CanvasTexture(colorCanvas), 4.5, 4.5, true),
    bumpMap: configureTexture(new THREE.CanvasTexture(bumpCanvas), 4.5, 4.5, false),
  };
  floorCache.set(id, bundle);
  return bundle;
}

export function getWallTextureBundle(id: WallMaterialId): PBRTextureBundle {
  const cached = wallCache.get(id);
  if (cached) return cached;

  const meta = WALL_MATERIALS[id];
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = createNoiseSeed(id.length * 4129);
  ctx.fillStyle = meta.color;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle architectural plaster/linen grain
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = id === 'linen_wallpaper' ? 1 + rand() * 14 : 2 + rand() * 8;
    const h = id === 'linen_wallpaper' ? 1.2 : 2 + rand() * 8;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(40,35,30,0.025)';
    ctx.fillRect(x, y, w, h);

    bCtx.fillStyle = rand() > 0.5 ? 'rgba(150,150,150,0.12)' : 'rgba(110,110,110,0.12)';
    bCtx.fillRect(x, y, w, h);
  }

  const bundle: PBRTextureBundle = {
    map: configureTexture(new THREE.CanvasTexture(colorCanvas), 3, 2, true),
    bumpMap: configureTexture(new THREE.CanvasTexture(bumpCanvas), 3, 2, false),
  };
  wallCache.set(id, bundle);
  return bundle;
}
