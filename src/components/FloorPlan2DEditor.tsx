import React, { useRef, useState, useMemo } from 'react';
import { DoorOpen, Square, Trash2, PenTool, MousePointer, Grid } from 'lucide-react';
import { useDesignStore } from '../store/useDesignStore';
import type { Vec2, WallSegment } from '../types/design';

const GRID_STEP = 0.25; // 25cm snap
const PIXELS_PER_METER = 64;

function snapValue(v: number): number {
  return Math.round(v / GRID_STEP) * GRID_STEP;
}

function wallLength(w: WallSegment): number {
  return Math.hypot(w.end.x - w.start.x, w.end.z - w.start.z);
}

export const FloorPlan2DEditor: React.FC = () => {
  const {
    scene,
    selectedWallId,
    selectWall,
    addWall,
    deleteWall,
    addOpeningToWall,
    clearWallOpenings,
  } = useDesignStore();

  const [tool, setTool] = useState<'draw' | 'select'>('draw');
  const [draftStart, setDraftStart] = useState<Vec2 | null>(null);
  const [cursorWorld, setCursorWorld] = useState<Vec2 | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const selectedWall = useMemo(
    () => scene.walls.find((w) => w.id === selectedWallId) ?? null,
    [scene.walls, selectedWallId]
  );

  // Compute approximate bounding area in m^2
  const approxArea = useMemo(() => {
    if (scene.walls.length < 2) return 0;
    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    scene.walls.forEach((w) => {
      minX = Math.min(minX, w.start.x, w.end.x);
      maxX = Math.max(maxX, w.start.x, w.end.x);
      minZ = Math.min(minZ, w.start.z, w.end.z);
      maxZ = Math.max(maxZ, w.start.z, w.end.z);
    });
    return Math.max(0, (maxX - minX) * (maxZ - minZ));
  }, [scene.walls]);

  const toWorld = (clientX: number, clientY: number): Vec2 => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, z: 0 };
    const rect = svg.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const rawX = (clientX - rect.left - cx) / PIXELS_PER_METER;
    const rawZ = (clientY - rect.top - cy) / PIXELS_PER_METER;

    let x = snapValue(rawX);
    let z = snapValue(rawZ);

    // Endpoint magnet snap (within 0.35m)
    for (const w of scene.walls) {
      for (const pt of [w.start, w.end]) {
        if (Math.hypot(pt.x - rawX, pt.z - rawZ) < 0.32) {
          x = pt.x;
          z = pt.z;
          return { x, z };
        }
      }
    }
    return { x, z };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    setCursorWorld(toWorld(e.clientX, e.clientY));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool !== 'draw') return;
    if ((e.target as HTMLElement).dataset.wallHit === 'true') return;
    const pt = toWorld(e.clientX, e.clientY);
    if (!draftStart) {
      setDraftStart(pt);
    } else {
      addWall(draftStart, pt);
      setDraftStart(null);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setDraftStart(null);
  };

  return (
    <div className="relative w-full h-full bg-[#0b101d] overflow-hidden flex flex-col">
      {/* Top Floating 2D Tool Strip */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-surface-800/95 backdrop-blur-md border border-slate-700/70 rounded-xl px-2.5 py-1.5 shadow-xl">
        <button
          onClick={() => {
            setTool('draw');
            selectWall(null);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
            tool === 'draw'
              ? 'bg-sky-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-surface-700'
          }`}
        >
          <PenTool className="w-3.5 h-3.5" />
          绘制墙体
        </button>
        <button
          onClick={() => {
            setTool('select');
            setDraftStart(null);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
            tool === 'select'
              ? 'bg-sky-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-surface-700'
          }`}
        >
          <MousePointer className="w-3.5 h-3.5" />
          选中编辑
        </button>
        <div className="w-px h-4 bg-slate-700 mx-1" />
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 px-1.5">
          <Grid className="w-3.5 h-3.5 text-sky-400" />
          <span>估算面积：{approxArea.toFixed(1)} ㎡</span>
        </div>
      </div>

      {/* Selected Wall Action Bar */}
      {selectedWall && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 bg-surface-800/95 backdrop-blur-md border border-sky-500/40 rounded-xl px-3 py-2 shadow-2xl">
          <span className="text-xs text-sky-300 font-medium mr-1">
            墙长 {wallLength(selectedWall).toFixed(2)}m
          </span>
          <button
            onClick={() => addOpeningToWall(selectedWall.id, 'door')}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-700 hover:bg-surface-600 text-xs text-slate-100"
          >
            <DoorOpen className="w-3.5 h-3.5 text-amber-400" />
            开房门
          </button>
          <button
            onClick={() => addOpeningToWall(selectedWall.id, 'window')}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-700 hover:bg-surface-600 text-xs text-slate-100"
          >
            <Square className="w-3.5 h-3.5 text-sky-400" />
            开普通窗
          </button>
          <button
            onClick={() => addOpeningToWall(selectedWall.id, 'french_window')}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-700 hover:bg-surface-600 text-xs text-slate-100"
          >
            <Square className="w-3.5 h-3.5 text-cyan-300" />
            开落地窗
          </button>
          {selectedWall.openings.length > 0 && (
            <button
              onClick={() => clearWallOpenings(selectedWall.id)}
              className="px-2.5 py-1 rounded-lg bg-surface-700 hover:bg-surface-600 text-xs text-slate-300"
            >
              清空门窗
            </button>
          )}
          <button
            onClick={() => deleteWall(selectedWall.id)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-xs text-rose-300"
          >
            <Trash2 className="w-3.5 h-3.5" />
            删除墙体
          </button>
        </div>
      )}

      {/* Interactive SVG Blueprint Canvas */}
      <svg
        ref={svgRef}
        className="w-full h-full touch-none cursor-crosshair"
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onContextMenu={handleContextMenu}
      >
        <defs>
          <pattern
            id="grid-minor"
            width={PIXELS_PER_METER * 0.25}
            height={PIXELS_PER_METER * 0.25}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${PIXELS_PER_METER * 0.25} 0 L 0 0 0 ${PIXELS_PER_METER * 0.25}`}
              fill="none"
              stroke="rgba(148,163,184,0.08)"
              strokeWidth="1"
            />
          </pattern>
          <pattern
            id="grid-major"
            width={PIXELS_PER_METER}
            height={PIXELS_PER_METER}
            patternUnits="userSpaceOnUse"
          >
            <rect width={PIXELS_PER_METER} height={PIXELS_PER_METER} fill="url(#grid-minor)" />
            <path
              d={`M ${PIXELS_PER_METER} 0 L 0 0 0 ${PIXELS_PER_METER}`}
              fill="none"
              stroke="rgba(56,189,248,0.16)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect width="100%" height="100%" fill="url(#grid-major)" />

        <g transform="translate(0, 0)">
          {/* Center Origin Group via percentage SVG nested */}
          <svg x="50%" y="50%" className="overflow-visible">
            {/* Furniture footprints */}
            {scene.furniture.map((item) => (
              <g
                key={item.id}
                transform={`translate(${item.position[0] * PIXELS_PER_METER}, ${
                  item.position[2] * PIXELS_PER_METER
                }) rotate(${(-item.rotationY * 180) / Math.PI})`}
              >
                <rect
                  x={-20 * item.scale}
                  y={-14 * item.scale}
                  width={40 * item.scale}
                  height={28 * item.scale}
                  rx={5}
                  fill={item.primaryColor}
                  fillOpacity={0.35}
                  stroke={item.primaryColor}
                  strokeWidth={1.5}
                />
                <text
                  y={4}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize={9}
                  className="pointer-events-none"
                >
                  {item.name.slice(0, 4)}
                </text>
              </g>
            ))}

            {/* Existing Walls */}
            {scene.walls.map((w) => {
              const x1 = w.start.x * PIXELS_PER_METER;
              const y1 = w.start.z * PIXELS_PER_METER;
              const x2 = w.end.x * PIXELS_PER_METER;
              const y2 = w.end.z * PIXELS_PER_METER;
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;
              const isSelected = w.id === selectedWallId;
              const len = wallLength(w);

              return (
                <g key={w.id}>
                  <line
                    data-wall-hit="true"
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isSelected ? '#38bdf8' : '#e2e8f0'}
                    strokeWidth={w.thickness * PIXELS_PER_METER}
                    strokeLinecap="round"
                    className="cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      selectWall(w.id);
                      setTool('select');
                    }}
                  />
                  {/* Openings indicators */}
                  {w.openings.map((op) => {
                    const ox = x1 + (x2 - x1) * op.position;
                    const oy = y1 + (y2 - y1) * op.position;
                    const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
                    const ow = op.width * PIXELS_PER_METER;
                    return (
                      <g key={op.id} transform={`translate(${ox}, ${oy}) rotate(${angle})`}>
                        <rect
                          x={-ow / 2}
                          y={-7}
                          width={ow}
                          height={14}
                          fill={op.type === 'door' ? '#f59e0b' : '#38bdf8'}
                          rx={2}
                        />
                      </g>
                    );
                  })}
                  {/* Endpoints */}
                  <circle cx={x1} cy={y1} r={4.5} fill="#38bdf8" />
                  <circle cx={x2} cy={y2} r={4.5} fill="#38bdf8" />
                  {/* Dimension Label */}
                  <rect
                    x={midX - 24}
                    y={midY - 11}
                    width={48}
                    height={18}
                    rx={4}
                    fill="#0f172a"
                    fillOpacity={0.85}
                    stroke="#334155"
                    strokeWidth={1}
                  />
                  <text
                    x={midX}
                    y={midY + 2}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize={10}
                    className="pointer-events-none"
                  >
                    {len.toFixed(2)}m
                  </text>
                </g>
              );
            })}

            {/* Draft Wall Preview */}
            {draftStart && cursorWorld && (
              <g className="pointer-events-none">
                <line
                  x1={draftStart.x * PIXELS_PER_METER}
                  y1={draftStart.z * PIXELS_PER_METER}
                  x2={cursorWorld.x * PIXELS_PER_METER}
                  y2={cursorWorld.z * PIXELS_PER_METER}
                  stroke="#38bdf8"
                  strokeWidth={10}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                />
                <text
                  x={((draftStart.x + cursorWorld.x) / 2) * PIXELS_PER_METER}
                  y={((draftStart.z + cursorWorld.z) / 2) * PIXELS_PER_METER - 12}
                  textAnchor="middle"
                  fill="#38bdf8"
                  fontSize={12}
                  fontWeight="bold"
                >
                  {Math.hypot(
                    cursorWorld.x - draftStart.x,
                    cursorWorld.z - draftStart.z
                  ).toFixed(2)}
                  m
                </text>
              </g>
            )}

            {/* Cursor snap indicator */}
            {tool === 'draw' && cursorWorld && (
              <circle
                cx={cursorWorld.x * PIXELS_PER_METER}
                cy={cursorWorld.z * PIXELS_PER_METER}
                r={6}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={2}
                className="pointer-events-none"
              />
            )}
          </svg>
        </g>
      </svg>

      {/* Hint Footer */}
      <div className="absolute top-3 left-3 z-10 hidden sm:block bg-surface-800/80 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-700/60 text-[11px] text-slate-400">
        {tool === 'draw'
          ? '点击两点绘制墙体（自动吸附 0.25m 网格与墙角，右键取消）'
          : '点击任意墙体可添加房门、窗户或删除墙体'}
      </div>
    </div>
  );
};
