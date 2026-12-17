import type { ProjectScene, QualityTier } from '../types/design';

const DB_NAME = 'lumina_3d_studio_db';
const STORE_NAME = 'scenes';
const CURRENT_KEY = 'current_scene_v1';

export function isTauriEnv(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function detectPlatform(): 'windows' | 'macos' | 'android' | 'ios' | 'web' {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua) || (ua.includes('mac') && 'ontouchend' in document)) {
    return 'ios';
  }
  if (/android/.test(ua)) return 'android';
  if (/win/.test(ua)) return 'windows';
  if (/mac/.test(ua)) return 'macos';
  return 'web';
}

export function getDefaultQualityTier(): QualityTier {
  const platform = detectPlatform();
  if (platform === 'ios' || platform === 'android') {
    return 'medium';
  }
  return 'high';
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveSceneLocal(scene: ProjectScene): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(scene, CURRENT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(CURRENT_KEY, JSON.stringify(scene));
    } catch {
      // Ignore quota errors
    }
  }
}

export async function loadSceneLocal(): Promise<ProjectScene | null> {
  try {
    const db = await openDB();
    const res = await new Promise<ProjectScene | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(CURRENT_KEY);
      req.onsuccess = () => resolve(req.result as ProjectScene | undefined);
      req.onerror = () => reject(req.error);
    });
    if (res && Array.isArray(res.walls)) return res;
  } catch {
    // Fallback to localStorage
  }
  try {
    const raw = localStorage.getItem(CURRENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectScene;
      if (parsed && Array.isArray(parsed.walls)) return parsed;
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

export function exportSceneJson(scene: ProjectScene): void {
  const blob = new Blob([JSON.stringify(scene, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${scene.name.replace(/\s+/g, '_')}.lumina.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}
