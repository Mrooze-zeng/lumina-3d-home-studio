export interface Vec2 {
  x: number;
  z: number;
}

export type OpeningType = 'door' | 'window' | 'french_window';

export interface WallOpening {
  id: string;
  type: OpeningType;
  /** Distance ratio along the wall (0.15 - 0.85) */
  position: number;
  width: number;
  height: number;
  sillHeight: number;
}

export interface WallSegment {
  id: string;
  start: Vec2;
  end: Vec2;
  thickness: number;
  height: number;
  openings: WallOpening[];
}

export type FurnitureCategory =
  | 'seating'
  | 'table'
  | 'bedroom'
  | 'storage'
  | 'lighting'
  | 'decor';

export type FurnitureType =
  | 'sofa_l'
  | 'sofa_3seat'
  | 'armchair'
  | 'coffee_table'
  | 'dining_table'
  | 'tv_console'
  | 'bed_queen'
  | 'nightstand'
  | 'wardrobe'
  | 'bookshelf'
  | 'floor_lamp'
  | 'pendant_light'
  | 'rug'
  | 'plant_monstera'
  | 'plant_olive'
  | 'wall_art'
  | 'vase_set'
  | 'custom_glb';

export interface FurnitureItem {
  id: string;
  type: FurnitureType;
  name: string;
  category: FurnitureCategory;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  primaryColor: string;
  accentColor: string;
  /** Optional local/imported GLB blob or URL */
  glbUrl?: string;
}

export type FloorMaterialId =
  | 'oak_parquet'
  | 'walnut_wood'
  | 'carrara_marble'
  | 'warm_terrazzo'
  | 'microcement'
  | 'tatami_ash';

export type WallMaterialId =
  | 'warm_plaster'
  | 'ivory_matte'
  | 'cream_microcement'
  | 'sage_green'
  | 'slate_minimal'
  | 'linen_wallpaper';

export type StylePresetId =
  | 'modern_minimal'
  | 'cream_wood'
  | 'quiet_luxury'
  | 'japanese_wabi'
  | 'nordic_bright';

export type ViewMode = '3d_orbit' | '3d_tour360' | '2d_plan';
export type QualityTier = 'high' | 'medium' | 'low';

export interface LightingSettings {
  sunAzimuth: number;
  sunElevation: number;
  sunIntensity: number;
  ambientIntensity: number;
  indoorLightsOn: boolean;
  indoorColorTemp: 'warm' | 'neutral' | 'cool';
  exposure: number;
  showCeiling: boolean;
}

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ProjectScene {
  id: string;
  name: string;
  updatedAt: number;
  styleId: StylePresetId;
  floorMaterial: FloorMaterialId;
  wallMaterial: WallMaterialId;
  baseboardColor: string;
  ceilingHeight: number;
  walls: WallSegment[];
  furniture: FurnitureItem[];
  lighting: LightingSettings;
}

export interface FurnitureCatalogEntry {
  type: FurnitureType;
  name: string;
  category: FurnitureCategory;
  defaultColor: string;
  defaultAccent: string;
  dimensions: [number, number, number]; // width, height, depth in meters
  description: string;
}

export interface StylePreset {
  id: StylePresetId;
  name: string;
  tagline: string;
  previewGradient: string;
  floorMaterial: FloorMaterialId;
  wallMaterial: WallMaterialId;
  baseboardColor: string;
  lighting: Partial<LightingSettings>;
  palette: string[];
}
