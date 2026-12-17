import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useDesignStore } from '../../store/useDesignStore';
import { RoomArchitecture } from './RoomArchitecture';
import { FurnitureModel } from './FurnitureModels';
import type { FurnitureItem } from '../../types/design';

interface Scene3DCanvasProps {
  onRegisterScreenshot?: (fn: () => string | null) => void;
}

const CameraRig: React.FC<{
  isDraggingItem: boolean;
}> = ({ isDraggingItem }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const viewMode = useDesignStore((s) => s.viewMode);
  const tourTarget = useDesignStore((s) => s.tourTarget);
  const gyroEnabled = useDesignStore((s) => s.gyroEnabled);

  const gyroOffset = useRef({ alpha: 0, beta: 0 });

  // Switch between 360 Orbit and 360 Interior Panorama Tour
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (viewMode === '3d_tour360') {
      const [tx, ty, tz] = tourTarget;
      camera.position.set(tx, ty, tz);
      controls.target.set(tx, ty, tz - 0.01);
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.rotateSpeed = -0.55; // Natural 360 panorama drag direction
      controls.maxPolarAngle = Math.PI * 0.85;
      controls.minPolarAngle = Math.PI * 0.15;
      controls.update();
    } else {
      camera.position.set(6.8, 5.8, 6.8);
      controls.target.set(0, 0.8, 0);
      controls.enableZoom = true;
      controls.enablePan = true;
      controls.rotateSpeed = 0.75;
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
      controls.minPolarAngle = 0.15;
      controls.update();
    }
  }, [viewMode, camera, tourTarget]);

  // Mobile Gyroscope 360° Look Around
  useEffect(() => {
    if (!gyroEnabled || viewMode !== '3d_tour360') return;
    const handler = (e: DeviceOrientationEvent) => {
      if (e.alpha != null && e.beta != null) {
        gyroOffset.current.alpha = THREE.MathUtils.degToRad(e.alpha);
        gyroOffset.current.beta = THREE.MathUtils.degToRad(e.beta - 90);
      }
    };
    window.addEventListener('deviceorientation', handler);
    return () => window.removeEventListener('deviceorientation', handler);
  }, [gyroEnabled, viewMode]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (gyroEnabled && viewMode === '3d_tour360') {
      const [tx, ty, tz] = tourTarget;
      const yaw = gyroOffset.current.alpha;
      const pitch = THREE.MathUtils.clamp(gyroOffset.current.beta, -0.7, 0.7);
      controls.target.set(
        tx + Math.sin(yaw) * Math.cos(pitch) * 0.05,
        ty + Math.sin(pitch) * 0.05,
        tz - Math.cos(yaw) * Math.cos(pitch) * 0.05
      );
      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingItem}
      enableDamping
      dampingFactor={0.08}
      minDistance={viewMode === '3d_tour360' ? 0.01 : 2.0}
      maxDistance={viewMode === '3d_tour360' ? 0.05 : 22}
    />
  );
};

const ScreenshotBridge: React.FC<{
  onRegister?: (fn: () => string | null) => void;
}> = ({ onRegister }) => {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (!onRegister) return;
    onRegister(() => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/png');
    });
  }, [gl, scene, camera, onRegister]);
  return null;
};

interface InteractiveFurnitureProps {
  item: FurnitureItem;
  isSelected: boolean;
  indoorLightsOn: boolean;
  lightColor: string;
  onDragStart: () => void;
  onDragEnd: () => void;
}

const InteractiveFurniture: React.FC<InteractiveFurnitureProps> = ({
  item,
  isSelected,
  indoorLightsOn,
  lightColor,
  onDragStart,
  onDragEnd,
}) => {
  const selectFurniture = useDesignStore((s) => s.selectFurniture);
  const updateFurniture = useDesignStore((s) => s.updateFurniture);
  const viewMode = useDesignStore((s) => s.viewMode);

  const [dragging, setDragging] = useState(false);
  const dragPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -item.position[1]), [item.position]);
  const hitPoint = useMemo(() => new THREE.Vector3(), []);

  return (
    <group
      position={item.position}
      rotation={[0, item.rotationY, 0]}
      scale={item.scale}
      onPointerDown={(e) => {
        if (viewMode === '3d_tour360') return;
        e.stopPropagation();
        selectFurniture(item.id);
        setDragging(true);
        onDragStart();
        (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragging) return;
        e.stopPropagation();
        if (e.ray.intersectPlane(dragPlane, hitPoint)) {
          const snapX = Math.round(hitPoint.x * 20) / 20;
          const snapZ = Math.round(hitPoint.z * 20) / 20;
          updateFurniture(
            item.id,
            { position: [snapX, item.position[1], snapZ] },
            false
          );
        }
      }}
      onPointerUp={(e) => {
        if (!dragging) return;
        e.stopPropagation();
        setDragging(false);
        onDragEnd();
      }}
      onPointerCancel={() => {
        if (!dragging) return;
        setDragging(false);
        onDragEnd();
      }}
    >
      <FurnitureModel
        item={item}
        indoorLightsOn={indoorLightsOn}
        lightColor={lightColor}
      />

      {/* Selection Ring Indicator */}
      {isSelected && viewMode !== '3d_tour360' && (
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.64, 36]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};

export const Scene3DCanvas: React.FC<Scene3DCanvasProps> = ({
  onRegisterScreenshot,
}) => {
  const scene = useDesignStore((s) => s.scene);
  const quality = useDesignStore((s) => s.quality);
  const viewMode = useDesignStore((s) => s.viewMode);
  const selectedFurnitureId = useDesignStore((s) => s.selectedFurnitureId);
  const selectFurniture = useDesignStore((s) => s.selectFurniture);
  const setTourTarget = useDesignStore((s) => s.setTourTarget);

  const [isDraggingItem, setIsDraggingItem] = useState(false);

  const dpr: [number, number] =
    quality === 'high' ? [1, 2] : quality === 'medium' ? [1, 1.5] : [0.8, 1];
  const shadowMapSize = quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 512;

  const lightColor =
    scene.lighting.indoorColorTemp === 'warm'
      ? '#ffdfb0'
      : scene.lighting.indoorColorTemp === 'cool'
        ? '#dceeff'
        : '#fff6e8';

  const sunPos = useMemo<[number, number, number]>(() => {
    const az = THREE.MathUtils.degToRad(scene.lighting.sunAzimuth);
    const el = THREE.MathUtils.degToRad(scene.lighting.sunElevation);
    const dist = 14;
    return [
      Math.cos(el) * Math.sin(az) * dist,
      Math.max(2.5, Math.sin(el) * dist),
      Math.cos(el) * Math.cos(az) * dist,
    ];
  }, [scene.lighting.sunAzimuth, scene.lighting.sunElevation]);

  return (
    <div className="relative w-full h-full touch-none bg-[#0b101d]">
      <Canvas
        shadows
        dpr={dpr}
        camera={{ fov: viewMode === '3d_tour360' ? 70 : 45, near: 0.05, far: 120 }}
        gl={{
          antialias: quality !== 'low',
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: scene.lighting.exposure,
          powerPreference: quality === 'low' ? 'low-power' : 'high-performance',
        }}
        onPointerMissed={() => {
          if (viewMode !== '3d_tour360') {
            selectFurniture(null);
          }
        }}
      >
        <color attach="background" args={['#101726']} />

        {/* Offline Procedural HDRI Environment for Realistic PBR Reflections */}
        <Environment resolution={quality === 'high' ? 256 : 128} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#fff6e6"
            scale={[10, 6, 1]}
            position={[0, 6, -8]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            color="#d8ecff"
            scale={[12, 8, 1]}
            position={[8, 4, 4]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={1.2}
            color="#ffe5c4"
            scale={6}
            position={[0, 8, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.6}
            color="#94a3b8"
            scale={[16, 16, 1]}
            position={[0, -4, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>

        {/* Natural Daylight + Interior Fill */}
        <hemisphereLight
          args={['#eef6ff', '#524438', scene.lighting.ambientIntensity]}
        />
        <directionalLight
          position={sunPos}
          intensity={scene.lighting.sunIntensity}
          color="#fff4e0"
          castShadow
          shadow-mapSize-width={shadowMapSize}
          shadow-mapSize-height={shadowMapSize}
          shadow-camera-near={0.5}
          shadow-camera-far={35}
          shadow-camera-left={-8}
          shadow-camera-right={8}
          shadow-camera-top={8}
          shadow-camera-bottom={-8}
          shadow-bias={-0.0004}
        />

        {/* Soft Interior Ceiling Bounce */}
        {scene.lighting.indoorLightsOn && (
          <pointLight
            position={[0, scene.ceilingHeight - 0.35, 0]}
            color={lightColor}
            intensity={1.8}
            distance={12}
            decay={2}
          />
        )}

        {/* Room Walls, Doors, Windows, Floor, Ceiling */}
        <RoomArchitecture
          onFloorClick={
            viewMode === '3d_tour360'
              ? (pt) => setTourTarget([pt.x, 1.6, pt.z])
              : undefined
          }
        />

        {/* Furniture & Decor Items */}
        {scene.furniture.map((item) => (
          <InteractiveFurniture
            key={item.id}
            item={item}
            isSelected={item.id === selectedFurnitureId}
            indoorLightsOn={scene.lighting.indoorLightsOn}
            lightColor={lightColor}
            onDragStart={() => setIsDraggingItem(true)}
            onDragEnd={() => setIsDraggingItem(false)}
          />
        ))}

        {/* Realistic Ground Contact Shadows */}
        {quality !== 'low' && (
          <ContactShadows
            position={[0, 0.005, 0]}
            opacity={0.42}
            scale={14}
            blur={2.1}
            far={2.6}
            resolution={quality === 'high' ? 512 : 256}
          />
        )}

        <CameraRig isDraggingItem={isDraggingItem} />
        <ScreenshotBridge onRegister={onRegisterScreenshot} />
      </Canvas>

      {/* 360° Tour Hint Banner */}
      {viewMode === '3d_tour360' && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-10 bg-surface-900/85 backdrop-blur-md border border-sky-500/40 text-sky-200 text-xs px-4 py-2 rounded-full shadow-lg whitespace-nowrap">
          360° 全景漫游模式：拖动画面环顾四周 · 点击地面任意位置移动站位
        </div>
      )}
    </div>
  );
};
