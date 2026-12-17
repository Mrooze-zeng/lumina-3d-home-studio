import { create } from 'zustand';
import type {
  FloorMaterialId,
  FurnitureItem,
  FurnitureType,
  LightingSettings,
  OpeningType,
  ProjectScene,
  QualityTier,
  StylePresetId,
  Vec2,
  ViewMode,
  WallMaterialId,
} from '../types/design';
import {
  FLOORPLAN_TEMPLATES,
  FURNITURE_CATALOG,
  STYLE_PRESETS,
} from '../data/presets';
import {
  getDefaultQualityTier,
  loadSceneLocal,
  saveSceneLocal,
} from '../platform/storage';

const MAX_HISTORY = 30;

interface DesignStore {
  scene: ProjectScene;
  history: ProjectScene[];
  future: ProjectScene[];
  viewMode: ViewMode;
  quality: QualityTier;
  selectedFurnitureId: string | null;
  selectedWallId: string | null;
  gyroEnabled: boolean;
  tourTarget: [number, number, number];
  isHydrated: boolean;

  hydrate: () => Promise<void>;
  setViewMode: (mode: ViewMode) => void;
  setQuality: (q: QualityTier) => void;
  setGyroEnabled: (v: boolean) => void;
  setTourTarget: (pos: [number, number, number]) => void;

  selectFurniture: (id: string | null) => void;
  selectWall: (id: string | null) => void;

  loadTemplate: (templateId: string) => void;
  importScene: (scene: ProjectScene) => void;
  applyStylePreset: (styleId: StylePresetId) => void;
  setFloorMaterial: (mat: FloorMaterialId) => void;
  setWallMaterial: (mat: WallMaterialId) => void;
  setBaseboardColor: (color: string) => void;
  updateLighting: (partial: Partial<LightingSettings>) => void;

  addWall: (start: Vec2, end: Vec2) => void;
  deleteWall: (wallId: string) => void;
  addOpeningToWall: (wallId: string, type: OpeningType) => void;
  clearWallOpenings: (wallId: string) => void;

  addFurniture: (type: FurnitureType, customGlb?: { name: string; url: string }) => void;
  updateFurniture: (
    id: string,
    patch: Partial<Pick<FurnitureItem, 'position' | 'rotationY' | 'scale' | 'primaryColor' | 'accentColor'>>,
    recordHistory?: boolean
  ) => void;
  duplicateFurniture: (id: string) => void;
  deleteFurniture: (id: string) => void;

  undo: () => void;
  redo: () => void;
}

function cloneScene(scene: ProjectScene): ProjectScene {
  return JSON.parse(JSON.stringify(scene)) as ProjectScene;
}

const initialScene = FLOORPLAN_TEMPLATES[0].create();

export const useDesignStore = create<DesignStore>((set, get) => {
  const commit = (updater: (draft: ProjectScene) => void, recordHistory = true) => {
    const current = get().scene;
    const next = cloneScene(current);
    updater(next);
    next.updatedAt = Date.now();

    if (recordHistory) {
      const nextHistory = [...get().history.slice(-(MAX_HISTORY - 1)), cloneScene(current)];
      set({ scene: next, history: nextHistory, future: [] });
    } else {
      set({ scene: next });
    }
    void saveSceneLocal(next);
  };

  return {
    scene: initialScene,
    history: [],
    future: [],
    viewMode: '3d_orbit',
    quality: getDefaultQualityTier(),
    selectedFurnitureId: null,
    selectedWallId: null,
    gyroEnabled: false,
    tourTarget: [0, 1.6, 0.5],
    isHydrated: false,

    hydrate: async () => {
      const saved = await loadSceneLocal();
      if (saved) {
        set({ scene: saved, isHydrated: true });
      } else {
        set({ isHydrated: true });
      }
    },

    setViewMode: (viewMode) => set({ viewMode }),
    setQuality: (quality) => set({ quality }),
    setGyroEnabled: (gyroEnabled) => set({ gyroEnabled }),
    setTourTarget: (tourTarget) => set({ tourTarget }),

    selectFurniture: (selectedFurnitureId) =>
      set({ selectedFurnitureId, selectedWallId: null }),
    selectWall: (selectedWallId) =>
      set({ selectedWallId, selectedFurnitureId: null }),

    loadTemplate: (templateId) => {
      const tpl = FLOORPLAN_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return;
      const fresh = tpl.create();
      set((s) => ({
        scene: fresh,
        history: [...s.history.slice(-(MAX_HISTORY - 1)), cloneScene(s.scene)],
        future: [],
        selectedFurnitureId: null,
        selectedWallId: null,
        tourTarget: [0, 1.6, 0.5],
      }));
      void saveSceneLocal(fresh);
    },

    importScene: (imported) => {
      const safe = cloneScene(imported);
      safe.updatedAt = Date.now();
      set((s) => ({
        scene: safe,
        history: [...s.history.slice(-(MAX_HISTORY - 1)), cloneScene(s.scene)],
        future: [],
        selectedFurnitureId: null,
        selectedWallId: null,
      }));
      void saveSceneLocal(safe);
    },

    applyStylePreset: (styleId) => {
      const preset = STYLE_PRESETS.find((p) => p.id === styleId);
      if (!preset) return;
      commit((draft) => {
        draft.styleId = preset.id;
        draft.floorMaterial = preset.floorMaterial;
        draft.wallMaterial = preset.wallMaterial;
        draft.baseboardColor = preset.baseboardColor;
        draft.lighting = { ...draft.lighting, ...preset.lighting };
      });
    },

    setFloorMaterial: (mat) =>
      commit((draft) => {
        draft.floorMaterial = mat;
      }),

    setWallMaterial: (mat) =>
      commit((draft) => {
        draft.wallMaterial = mat;
      }),

    setBaseboardColor: (color) =>
      commit((draft) => {
        draft.baseboardColor = color;
      }),

    updateLighting: (partial) =>
      commit(
        (draft) => {
          draft.lighting = { ...draft.lighting, ...partial };
        },
        false
      ),

    addWall: (start, end) => {
      const dx = end.x - start.x;
      const dz = end.z - start.z;
      if (Math.hypot(dx, dz) < 0.35) return;
      const id = `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      commit((draft) => {
        draft.walls.push({
          id,
          start,
          end,
          thickness: 0.2,
          height: draft.ceilingHeight,
          openings: [],
        });
      });
      set({ selectedWallId: id, selectedFurnitureId: null });
    },

    deleteWall: (wallId) => {
      commit((draft) => {
        draft.walls = draft.walls.filter((w) => w.id !== wallId);
      });
      if (get().selectedWallId === wallId) {
        set({ selectedWallId: null });
      }
    },

    addOpeningToWall: (wallId, type) => {
      commit((draft) => {
        const wall = draft.walls.find((w) => w.id === wallId);
        if (!wall) return;
        const len = Math.hypot(wall.end.x - wall.start.x, wall.end.z - wall.start.z);
        if (len < 1.2) return;
        const spec =
          type === 'door'
            ? { width: Math.min(0.95, len * 0.45), height: 2.15, sillHeight: 0 }
            : type === 'french_window'
              ? { width: Math.min(2.4, len * 0.6), height: 2.3, sillHeight: 0.15 }
              : { width: Math.min(1.5, len * 0.5), height: 1.45, sillHeight: 0.9 };
        const offset = wall.openings.length === 0 ? 0.5 : wall.openings.length === 1 ? 0.28 : 0.72;
        wall.openings.push({
          id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          type,
          position: offset,
          ...spec,
        });
      });
    },

    clearWallOpenings: (wallId) => {
      commit((draft) => {
        const wall = draft.walls.find((w) => w.id === wallId);
        if (wall) wall.openings = [];
      });
    },

    addFurniture: (type, customGlb) => {
      const entry = FURNITURE_CATALOG.find((c) => c.type === type);
      const id = `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const jitterX = (Math.random() - 0.5) * 1.2;
      const jitterZ = (Math.random() - 0.5) * 1.2;
      const y = type === 'pendant_light' ? get().scene.ceilingHeight - 0.6 : type === 'wall_art' ? 1.55 : 0;

      const item: FurnitureItem = {
        id,
        type,
        name: customGlb?.name ?? entry?.name ?? '自定义 3D 模型',
        category: entry?.category ?? 'decor',
        position: [Number(jitterX.toFixed(2)), y, Number(jitterZ.toFixed(2))],
        rotationY: 0,
        scale: 1,
        primaryColor: entry?.defaultColor ?? '#e4ddd3',
        accentColor: entry?.defaultAccent ?? '#4a3f35',
        glbUrl: customGlb?.url,
      };

      commit((draft) => {
        draft.furniture.push(item);
      });
      set({ selectedFurnitureId: id, selectedWallId: null });
    },

    updateFurniture: (id, patch, recordHistory = true) => {
      commit((draft) => {
        const target = draft.furniture.find((f) => f.id === id);
        if (!target) return;
        Object.assign(target, patch);
      }, recordHistory);
    },

    duplicateFurniture: (id) => {
      const orig = get().scene.furniture.find((f) => f.id === id);
      if (!orig) return;
      const newId = `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      commit((draft) => {
        draft.furniture.push({
          ...cloneScene(draft).furniture.find((f) => f.id === id)!,
          id: newId,
          position: [orig.position[0] + 0.5, orig.position[1], orig.position[2] + 0.5],
        });
      });
      set({ selectedFurnitureId: newId });
    },

    deleteFurniture: (id) => {
      commit((draft) => {
        draft.furniture = draft.furniture.filter((f) => f.id !== id);
      });
      if (get().selectedFurnitureId === id) {
        set({ selectedFurnitureId: null });
      }
    },

    undo: () => {
      const { history, scene, future } = get();
      if (history.length === 0) return;
      const prev = history[history.length - 1];
      set({
        scene: prev,
        history: history.slice(0, -1),
        future: [cloneScene(scene), ...future.slice(0, MAX_HISTORY - 1)],
        selectedFurnitureId: null,
        selectedWallId: null,
      });
      void saveSceneLocal(prev);
    },

    redo: () => {
      const { history, scene, future } = get();
      if (future.length === 0) return;
      const next = future[0];
      set({
        scene: next,
        history: [...history.slice(-(MAX_HISTORY - 1)), cloneScene(scene)],
        future: future.slice(1),
        selectedFurnitureId: null,
        selectedWallId: null,
      });
      void saveSceneLocal(next);
    },
  };
});
