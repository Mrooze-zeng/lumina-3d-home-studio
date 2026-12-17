import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useDesignStore } from '../../store/useDesignStore';
import { FLOOR_MATERIALS, WALL_MATERIALS } from '../../data/presets';
import {
  getFloorTextureBundle,
  getWallTextureBundle,
} from '../../engine/proceduralTextures';
import type { WallSegment } from '../../types/design';

interface WallMeshProps {
  wall: WallSegment;
  wallColor: string;
  wallRoughness: number;
  wallMap: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  baseboardColor: string;
}

const SingleWall3D: React.FC<WallMeshProps> = ({
  wall,
  wallColor,
  wallRoughness,
  wallMap,
  wallBump,
  baseboardColor,
}) => {
  const dx = wall.end.x - wall.start.x;
  const dz = wall.end.z - wall.start.z;
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);
  const cx = (wall.start.x + wall.end.x) / 2;
  const cz = (wall.start.z + wall.end.z) / 2;
  const t = wall.thickness;
  const h = wall.height;

  // Sort openings along the wall in local X [-length/2, +length/2]
  const intervals = useMemo(() => {
    const sorted = [...wall.openings]
      .map((op) => {
        const center = (op.position - 0.5) * length;
        const half = Math.min(op.width / 2, length * 0.42);
        return {
          ...op,
          left: Math.max(-length / 2 + 0.1, center - half),
          right: Math.min(length / 2 - 0.1, center + half),
        };
      })
      .sort((a, b) => a.left - b.left);

    const solidSegments: { start: number; end: number }[] = [];
    let cursor = -length / 2;
    for (const op of sorted) {
      if (op.left > cursor + 0.02) {
        solidSegments.push({ start: cursor, end: op.left });
      }
      cursor = Math.max(cursor, op.right);
    }
    if (cursor < length / 2 - 0.02) {
      solidSegments.push({ start: cursor, end: length / 2 });
    }
    return { openings: sorted, solidSegments };
  }, [wall.openings, length]);

  const wallMatProps = {
    color: wallColor,
    map: wallMap,
    bumpMap: wallBump,
    bumpScale: 0.008,
    roughness: wallRoughness,
    metalness: 0.02,
  };

  return (
    <group position={[cx, 0, cz]} rotation={[0, -angle, 0]}>
      {/* Full-height solid segments */}
      {intervals.solidSegments.map((seg, idx) => {
        const segW = seg.end - seg.start;
        const segX = (seg.start + seg.end) / 2;
        return (
          <group key={`solid-${idx}`}>
            <mesh position={[segX, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[segW, h, t]} />
              <meshStandardMaterial {...wallMatProps} />
            </mesh>
            {/* Baseboard on both faces */}
            <mesh position={[segX, 0.055, t / 2 + 0.006]} receiveShadow>
              <boxGeometry args={[segW, 0.11, 0.014]} />
              <meshStandardMaterial color={baseboardColor} roughness={0.45} metalness={0.08} />
            </mesh>
            <mesh position={[segX, 0.055, -t / 2 - 0.006]} receiveShadow>
              <boxGeometry args={[segW, 0.11, 0.014]} />
              <meshStandardMaterial color={baseboardColor} roughness={0.45} metalness={0.08} />
            </mesh>
          </group>
        );
      })}

      {/* Openings: lintel, sill, frame, glass or door leaf */}
      {intervals.openings.map((op) => {
        const opW = op.right - op.left;
        const opX = (op.left + op.right) / 2;
        const topY = Math.min(h, op.sillHeight + op.height);
        const lintelH = Math.max(0, h - topY);
        const sillH = Math.max(0, op.sillHeight);
        const frameThick = 0.045;

        return (
          <group key={op.id}>
            {/* Top lintel wall */}
            {lintelH > 0.02 && (
              <mesh position={[opX, topY + lintelH / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[opW, lintelH, t]} />
                <meshStandardMaterial {...wallMatProps} />
              </mesh>
            )}
            {/* Bottom sill wall */}
            {sillH > 0.02 && (
              <group>
                <mesh position={[opX, sillH / 2, 0]} castShadow receiveShadow>
                  <boxGeometry args={[opW, sillH, t]} />
                  <meshStandardMaterial {...wallMatProps} />
                </mesh>
                <mesh position={[opX, 0.055, t / 2 + 0.006]} receiveShadow>
                  <boxGeometry args={[opW, 0.11, 0.014]} />
                  <meshStandardMaterial color={baseboardColor} roughness={0.45} />
                </mesh>
                <mesh position={[opX, 0.055, -t / 2 - 0.006]} receiveShadow>
                  <boxGeometry args={[opW, 0.11, 0.014]} />
                  <meshStandardMaterial color={baseboardColor} roughness={0.45} />
                </mesh>
              </group>
            )}

            {/* Window or Door Assembly */}
            {op.type === 'door' ? (
              <group position={[opX, op.height / 2, 0]}>
                {/* Door frame */}
                <mesh position={[-opW / 2 + 0.025, 0, 0]} castShadow>
                  <boxGeometry args={[0.05, op.height, t + 0.025]} />
                  <meshStandardMaterial color="#6e4f37" roughness={0.5} />
                </mesh>
                <mesh position={[opW / 2 - 0.025, 0, 0]} castShadow>
                  <boxGeometry args={[0.05, op.height, t + 0.025]} />
                  <meshStandardMaterial color="#6e4f37" roughness={0.5} />
                </mesh>
                <mesh position={[0, op.height / 2 - 0.025, 0]} castShadow>
                  <boxGeometry args={[opW, 0.05, t + 0.025]} />
                  <meshStandardMaterial color="#6e4f37" roughness={0.5} />
                </mesh>
                {/* Door leaf */}
                <mesh position={[0, 0, 0]} castShadow receiveShadow>
                  <boxGeometry args={[opW - 0.09, op.height - 0.05, 0.048]} />
                  <meshStandardMaterial color="#8c674a" roughness={0.45} metalness={0.05} />
                </mesh>
                {/* Brass door handle */}
                <mesh position={[opW / 2 - 0.14, -0.08, 0.045]} castShadow>
                  <boxGeometry args={[0.12, 0.025, 0.04]} />
                  <meshStandardMaterial color="#c9a55c" roughness={0.25} metalness={0.85} />
                </mesh>
                <mesh position={[opW / 2 - 0.14, -0.08, -0.045]} castShadow>
                  <boxGeometry args={[0.12, 0.025, 0.04]} />
                  <meshStandardMaterial color="#c9a55c" roughness={0.25} metalness={0.85} />
                </mesh>
              </group>
            ) : (
              <group position={[opX, sillH + op.height / 2, 0]}>
                {/* Slim dark aluminum frame */}
                <mesh position={[0, op.height / 2 - frameThick / 2, 0]} castShadow>
                  <boxGeometry args={[opW, frameThick, t * 0.65]} />
                  <meshStandardMaterial color="#25282e" roughness={0.35} metalness={0.7} />
                </mesh>
                <mesh position={[0, -op.height / 2 + frameThick / 2, 0]} castShadow>
                  <boxGeometry args={[opW, frameThick, t * 0.72]} />
                  <meshStandardMaterial color="#25282e" roughness={0.35} metalness={0.7} />
                </mesh>
                <mesh position={[-opW / 2 + frameThick / 2, 0, 0]} castShadow>
                  <boxGeometry args={[frameThick, op.height, t * 0.65]} />
                  <meshStandardMaterial color="#25282e" roughness={0.35} metalness={0.7} />
                </mesh>
                <mesh position={[opW / 2 - frameThick / 2, 0, 0]} castShadow>
                  <boxGeometry args={[frameThick, op.height, t * 0.65]} />
                  <meshStandardMaterial color="#25282e" roughness={0.35} metalness={0.7} />
                </mesh>
                {/* Center mullion */}
                {opW > 1.5 && (
                  <mesh position={[0, 0, 0]} castShadow>
                    <boxGeometry args={[0.032, op.height - frameThick * 2, t * 0.45]} />
                    <meshStandardMaterial color="#25282e" roughness={0.35} metalness={0.7} />
                  </mesh>
                )}
                {/* Architectural Glass Pane */}
                <mesh position={[0, 0, 0]}>
                  <boxGeometry args={[opW - frameThick * 2, op.height - frameThick * 2, 0.015]} />
                  <meshPhysicalMaterial
                    color="#d9eef9"
                    transparent
                    opacity={0.24}
                    roughness={0.05}
                    metalness={0.1}
                    reflectivity={0.9}
                  />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};

interface RoomArchitectureProps {
  onFloorClick?: (point: THREE.Vector3) => void;
}

export const RoomArchitecture: React.FC<RoomArchitectureProps> = ({ onFloorClick }) => {
  const scene = useDesignStore((s) => s.scene);
  const viewMode = useDesignStore((s) => s.viewMode);

  const floorMeta = FLOOR_MATERIALS[scene.floorMaterial];
  const wallMeta = WALL_MATERIALS[scene.wallMaterial];

  const floorTextures = useMemo(
    () => getFloorTextureBundle(scene.floorMaterial),
    [scene.floorMaterial]
  );
  const wallTextures = useMemo(
    () => getWallTextureBundle(scene.wallMaterial),
    [scene.wallMaterial]
  );

  // Compute room floor bounds dynamically from walls
  const bounds = useMemo(() => {
    if (scene.walls.length === 0) {
      return { cx: 0, cz: 0, width: 8, depth: 6 };
    }
    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const w of scene.walls) {
      minX = Math.min(minX, w.start.x, w.end.x);
      maxX = Math.max(maxX, w.start.x, w.end.x);
      minZ = Math.min(minZ, w.start.z, w.end.z);
      maxZ = Math.max(maxZ, w.start.z, w.end.z);
    }
    return {
      cx: (minX + maxX) / 2,
      cz: (minZ + maxZ) / 2,
      width: Math.max(4, maxX - minX + 0.2),
      depth: Math.max(4, maxZ - minZ + 0.2),
    };
  }, [scene.walls]);

  return (
    <group>
      {/* Main Interior Floor Slab */}
      <mesh
        position={[bounds.cx, -0.05, bounds.cz]}
        receiveShadow
        onClick={(e) => {
          if (onFloorClick) {
            e.stopPropagation();
            onFloorClick(e.point);
          }
        }}
      >
        <boxGeometry args={[bounds.width, 0.1, bounds.depth]} />
        <meshStandardMaterial
          color="#ffffff"
          map={floorTextures.map}
          bumpMap={floorTextures.bumpMap}
          bumpScale={0.014}
          roughness={floorMeta.roughness}
          metalness={floorMeta.metalness}
        />
      </mesh>

      {/* Subtle Outer Ground Plane */}
      <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#161d2b" roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Ceiling: hidden in 3D orbit by default so interior layout is clearly visible;
          automatically shown in 360° interior tour (facing downward only) */}
      {(viewMode === '3d_tour360' || scene.lighting.showCeiling) && (
        <mesh
          position={[bounds.cx, scene.ceilingHeight, bounds.cz]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[bounds.width, bounds.depth]} />
          <meshStandardMaterial
            color="#f5f3ef"
            roughness={0.9}
            metalness={0.02}
            side={THREE.FrontSide}
          />
        </mesh>
      )}

      {/* Walls */}
      {scene.walls.map((wall) => (
        <SingleWall3D
          key={wall.id}
          wall={wall}
          wallColor={wallMeta.color}
          wallRoughness={wallMeta.roughness}
          wallMap={wallTextures.map}
          wallBump={wallTextures.bumpMap}
          baseboardColor={scene.baseboardColor}
        />
      ))}
    </group>
  );
};
