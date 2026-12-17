import React from 'react';
import { RotateCw, Copy, Trash2, X } from 'lucide-react';
import { useDesignStore } from '../store/useDesignStore';

const SWATCHES = [
  '#ebe4da',
  '#d2c4b0',
  '#b57b52',
  '#7a593f',
  '#4c4036',
  '#262930',
  '#7a8b74',
  '#516578',
  '#c6a25e',
];

export const SelectedItemBar: React.FC = () => {
  const {
    scene,
    selectedFurnitureId,
    selectFurniture,
    updateFurniture,
    duplicateFurniture,
    deleteFurniture,
    viewMode,
  } = useDesignStore();

  if (!selectedFurnitureId || viewMode !== '3d_orbit') return null;

  const item = scene.furniture.find((f) => f.id === selectedFurnitureId);
  if (!item) return null;

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[92vw] max-w-xl bg-surface-900/95 backdrop-blur-xl border border-sky-500/40 rounded-2xl p-3 shadow-2xl space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-sky-300 truncate">
          已选中：{item.name}（直接拖拽可移动）
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() =>
              updateFurniture(item.id, {
                rotationY: item.rotationY + Math.PI / 4,
              })
            }
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-800 hover:bg-surface-700 text-xs text-slate-100"
            title="旋转 45°"
          >
            <RotateCw className="w-3.5 h-3.5 text-sky-400" />
            旋转45°
          </button>
          <button
            onClick={() => duplicateFurniture(item.id)}
            className="p-1.5 rounded-lg bg-surface-800 hover:bg-surface-700 text-slate-200"
            title="复制"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => deleteFurniture(item.id)}
            className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300"
            title="删除"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => selectFurniture(null)}
            className="p-1.5 rounded-lg bg-surface-800 hover:bg-surface-700 text-slate-400"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Color Swatches & Scale */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-slate-400">主色</span>
          {SWATCHES.map((c) => (
            <button
              key={c}
              onClick={() => updateFurniture(item.id, { primaryColor: c })}
              className={`w-5 h-5 rounded-full border transition ${
                item.primaryColor === c
                  ? 'border-sky-400 scale-110 ring-2 ring-sky-400/40'
                  : 'border-white/20'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <label className="flex items-center gap-2 text-[11px] text-slate-300">
          <span>比例 {item.scale.toFixed(2)}x</span>
          <input
            type="range"
            min={0.6}
            max={1.6}
            step={0.05}
            value={item.scale}
            onChange={(e) =>
              updateFurniture(
                item.id,
                { scale: Number(e.target.value) },
                false
              )
            }
            className="w-24 accent-sky-400"
          />
        </label>
      </div>
    </div>
  );
};
