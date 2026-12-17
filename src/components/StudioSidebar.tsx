import React, { useRef, useState } from 'react';
import {
  Palette,
  Sofa,
  LayoutTemplate,
  Sun,
  Upload,
  Plus,
  Sparkles,
  Check,
} from 'lucide-react';
import { useDesignStore } from '../store/useDesignStore';
import {
  FLOOR_MATERIALS,
  FLOORPLAN_TEMPLATES,
  FURNITURE_CATALOG,
  STYLE_PRESETS,
  WALL_MATERIALS,
} from '../data/presets';
import type {
  FloorMaterialId,
  FurnitureCategory,
  WallMaterialId,
} from '../types/design';

type TabId = 'furniture' | 'style' | 'floorplan' | 'lighting';

const CATEGORY_LABELS: Record<FurnitureCategory, string> = {
  seating: '沙发座椅',
  table: '桌几餐台',
  bedroom: '卧室家具',
  storage: '柜体收纳',
  lighting: '灯具照明',
  decor: '软装饰品',
};

export const StudioSidebar: React.FC<{ onCloseMobile?: () => void }> = ({
  onCloseMobile,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('furniture');
  const [activeCat, setActiveCat] = useState<FurnitureCategory | 'all'>('all');
  const glbInputRef = useRef<HTMLInputElement | null>(null);

  const {
    scene,
    quality,
    setQuality,
    applyStylePreset,
    setFloorMaterial,
    setWallMaterial,
    updateLighting,
    addFurniture,
    loadTemplate,
    setViewMode,
  } = useDesignStore();

  const filteredCatalog =
    activeCat === 'all'
      ? FURNITURE_CATALOG
      : FURNITURE_CATALOG.filter((c) => c.category === activeCat);

  const handleGlbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    addFurniture('custom_glb', {
      name: file.name.replace(/\.(glb|gltf)$/i, ''),
      url,
    });
    setViewMode('3d_orbit');
    e.target.value = '';
    onCloseMobile?.();
  };

  return (
    <div className="flex flex-col h-full bg-surface-900/95 backdrop-blur-xl border-r border-slate-800/80 text-slate-100">
      {/* Tab Switcher */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-slate-800/80">
        {(
          [
            { id: 'furniture', label: '家具软装', icon: Sofa },
            { id: 'style', label: '风格材质', icon: Palette },
            { id: 'floorplan', label: '户型模板', icon: LayoutTemplate },
            { id: 'lighting', label: '光影画质', icon: Sun },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-[11px] font-medium transition ${
                active
                  ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                  : 'text-slate-400 hover:bg-surface-800 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {activeTab === 'furniture' && (
          <>
            {/* Import Custom GLB Button */}
            <div className="bg-gradient-to-r from-sky-500/10 to-indigo-500/10 border border-sky-500/25 rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-sky-200">
                    导入外部高精度 3D 模型
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    支持本地 .glb / .gltf 写实家具模型
                  </div>
                </div>
                <button
                  onClick={() => glbInputRef.current?.click()}
                  className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  导入
                </button>
                <input
                  ref={glbInputRef}
                  type="file"
                  accept=".glb,.gltf"
                  className="hidden"
                  onChange={handleGlbUpload}
                />
              </div>
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setActiveCat('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] transition ${
                  activeCat === 'all'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-surface-800 text-slate-300 hover:bg-surface-700'
                }`}
              >
                全部
              </button>
              {(Object.keys(CATEGORY_LABELS) as FurnitureCategory[]).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCat(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] transition ${
                    activeCat === cat
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-surface-800 text-slate-300 hover:bg-surface-700'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            {/* Catalog Cards */}
            <div className="grid grid-cols-2 gap-2">
              {filteredCatalog.map((item) => (
                <button
                  key={item.type}
                  onClick={() => {
                    addFurniture(item.type);
                    setViewMode('3d_orbit');
                    onCloseMobile?.();
                  }}
                  className="group text-left p-2.5 rounded-xl bg-surface-800/80 hover:bg-surface-700/90 border border-slate-800 hover:border-sky-500/40 transition flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/20"
                        style={{ backgroundColor: item.defaultColor }}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/20"
                        style={{ backgroundColor: item.defaultAccent }}
                      />
                    </div>
                    <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-400 transition" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-100 leading-snug">
                      {item.name}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                      {item.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {activeTab === 'style' && (
          <>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                整屋风格一键切换
              </div>
              <div className="space-y-2">
                {STYLE_PRESETS.map((preset) => {
                  const active = scene.styleId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => applyStylePreset(preset.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition flex items-center gap-3 ${
                        active
                          ? 'bg-sky-500/15 border-sky-500/50'
                          : 'bg-surface-800/80 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-lg shrink-0 border border-white/15 shadow-inner"
                        style={{ background: preset.previewGradient }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-slate-100 flex items-center justify-between">
                          <span>{preset.name}</span>
                          {active && <Check className="w-3.5 h-3.5 text-sky-400" />}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {preset.tagline}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-200 mb-2">
                地面材质（PBR 纹理）
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(FLOOR_MATERIALS) as FloorMaterialId[]).map((id) => {
                  const mat = FLOOR_MATERIALS[id];
                  const active = scene.floorMaterial === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setFloorMaterial(id)}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-left transition ${
                        active
                          ? 'bg-sky-500/15 border-sky-500/50'
                          : 'bg-surface-800/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-md shrink-0 border border-white/20"
                        style={{ backgroundColor: mat.color }}
                      />
                      <span className="text-[11px] text-slate-200 leading-tight">
                        {mat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-200 mb-2">
                墙面材质（乳胶漆 / 微水泥）
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(WALL_MATERIALS) as WallMaterialId[]).map((id) => {
                  const mat = WALL_MATERIALS[id];
                  const active = scene.wallMaterial === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setWallMaterial(id)}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-left transition ${
                        active
                          ? 'bg-sky-500/15 border-sky-500/50'
                          : 'bg-surface-800/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-md shrink-0 border border-white/20"
                        style={{ backgroundColor: mat.color }}
                      />
                      <span className="text-[11px] text-slate-200 leading-tight">
                        {mat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'floorplan' && (
          <div className="space-y-3">
            <div className="text-xs text-slate-400 leading-relaxed">
              选择一个预设户型快速起步，或切换到顶部的「2D 户型编辑」自由绘制墙体和门窗。
            </div>
            {FLOORPLAN_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                onClick={() => {
                  loadTemplate(tpl.id);
                  onCloseMobile?.();
                }}
                className="w-full text-left p-3 rounded-xl bg-surface-800/80 hover:bg-surface-700 border border-slate-800 hover:border-sky-500/40 transition"
              >
                <div className="text-xs font-semibold text-slate-100">
                  {tpl.name}
                </div>
                <div className="text-[11px] text-sky-400 mt-1">{tpl.areaLabel}</div>
              </button>
            ))}
          </div>
        )}

        {activeTab === 'lighting' && (
          <div className="space-y-4">
            {/* Quality Tier */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-200">
                渲染画质档位（多端自适应）
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'high', label: '高画质' },
                    { id: 'medium', label: '均衡' },
                    { id: 'low', label: '省电流畅' },
                  ] as const
                ).map((q) => (
                  <button
                    key={q.id}
                    onClick={() => setQuality(q.id)}
                    className={`py-1.5 rounded-lg text-xs font-medium transition ${
                      quality === q.id
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-surface-800 text-slate-300 hover:bg-surface-700'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Indoor Lights Toggle */}
            <div className="flex items-center justify-between bg-surface-800/80 rounded-xl p-3">
              <span className="text-xs font-medium text-slate-200">室内主灯与氛围灯</span>
              <button
                onClick={() =>
                  updateLighting({ indoorLightsOn: !scene.lighting.indoorLightsOn })
                }
                className={`w-11 h-6 rounded-full transition relative ${
                  scene.lighting.indoorLightsOn ? 'bg-sky-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                    scene.lighting.indoorLightsOn ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Show Ceiling Toggle */}
            <div className="flex items-center justify-between bg-surface-800/80 rounded-xl p-3">
              <span className="text-xs font-medium text-slate-200">3D 视图仰视显示天花板</span>
              <button
                onClick={() =>
                  updateLighting({ showCeiling: !scene.lighting.showCeiling })
                }
                className={`w-11 h-6 rounded-full transition relative ${
                  scene.lighting.showCeiling ? 'bg-sky-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                    scene.lighting.showCeiling ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Color Temp */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-200">室内灯光色温</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'warm', label: '3000K 暖光' },
                    { id: 'neutral', label: '4000K 自然' },
                    { id: 'cool', label: '5500K 明亮' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => updateLighting({ indoorColorTemp: c.id })}
                    className={`py-1.5 rounded-lg text-[11px] font-medium transition ${
                      scene.lighting.indoorColorTemp === c.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-surface-800 text-slate-300 hover:bg-surface-700'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-3 bg-surface-800/60 rounded-xl p-3">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>自然太阳光角度</span>
                  <span>{Math.round(scene.lighting.sunAzimuth)}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={scene.lighting.sunAzimuth}
                  onChange={(e) =>
                    updateLighting({ sunAzimuth: Number(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>太阳光照强度</span>
                  <span>{scene.lighting.sunIntensity.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={4}
                  step={0.1}
                  value={scene.lighting.sunIntensity}
                  onChange={(e) =>
                    updateLighting({ sunIntensity: Number(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>画面曝光度</span>
                  <span>{scene.lighting.exposure.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.5}
                  step={0.02}
                  value={scene.lighting.exposure}
                  onChange={(e) =>
                    updateLighting({ exposure: Number(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
