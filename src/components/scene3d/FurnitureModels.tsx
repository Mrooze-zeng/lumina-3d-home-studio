import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FurnitureItem } from '../../types/design';

interface FurnitureModelProps {
  item: FurnitureItem;
  indoorLightsOn: boolean;
  lightColor: string;
}

const CustomGlbModel: React.FC<{ url: string }> = ({ url }) => {
  const [model, setModel] = useState<THREE.Group | null>(null);

  useEffect(() => {
    const loader = new GLTFLoader();
    let active = true;
    loader.load(
      url,
      (gltf) => {
        if (!active) return;
        const root = gltf.scene;
        // Normalize size & align bottom to y=0
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.01);
        const targetScale = maxDim > 3.5 || maxDim < 0.2 ? 1.4 / maxDim : 1;
        root.scale.setScalar(targetScale);
        const scaledBox = new THREE.Box3().setFromObject(root);
        root.position.y -= scaledBox.min.y;
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        setModel(root);
      },
      undefined,
      () => {
        // Ignore broken custom GLB
      }
    );
    return () => {
      active = false;
    };
  }, [url]);

  if (!model) {
    return (
      <mesh position={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial color="#38bdf8" wireframe />
      </mesh>
    );
  }
  return <primitive object={model} />;
};

export const FurnitureModel: React.FC<FurnitureModelProps> = ({
  item,
  indoorLightsOn,
  lightColor,
}) => {
  const { type, primaryColor: c1, accentColor: c2, glbUrl } = item;

  if (type === 'custom_glb' && glbUrl) {
    return <CustomGlbModel url={glbUrl} />;
  }

  switch (type) {
    case 'sofa_l':
      return (
        <group>
          {/* Main Base */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.75, 0.24, 0.92]} />
            <meshStandardMaterial color={c1} roughness={0.85} />
          </mesh>
          {/* Chaise Lounge Extension */}
          <mesh position={[-0.92, 0.22, 0.82]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.24, 0.82]} />
            <meshStandardMaterial color={c1} roughness={0.85} />
          </mesh>
          {/* Seat Cushions */}
          {[-0.9, 0, 0.9].map((x, idx) => (
            <mesh key={idx} position={[x, 0.39, 0.04]} castShadow receiveShadow>
              <boxGeometry args={[0.86, 0.14, 0.8]} />
              <meshStandardMaterial color={c1} roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[-0.92, 0.39, 0.82]} castShadow receiveShadow>
            <boxGeometry args={[0.86, 0.14, 0.78]} />
            <meshStandardMaterial color={c1} roughness={0.9} />
          </mesh>
          {/* Backrest */}
          <mesh position={[0, 0.58, -0.37]} castShadow receiveShadow>
            <boxGeometry args={[2.75, 0.56, 0.18]} />
            <meshStandardMaterial color={c1} roughness={0.88} />
          </mesh>
          {/* Armrests */}
          <mesh position={[-1.31, 0.44, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.38, 0.92]} />
            <meshStandardMaterial color={c1} roughness={0.86} />
          </mesh>
          <mesh position={[1.31, 0.44, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.38, 0.92]} />
            <meshStandardMaterial color={c1} roughness={0.86} />
          </mesh>
          {/* Accent Throw Pillows */}
          {[-0.95, 0.85].map((x, idx) => (
            <mesh
              key={`p-${idx}`}
              position={[x, 0.58, -0.18]}
              rotation={[0.2, idx === 0 ? 0.25 : -0.25, 0]}
              castShadow
            >
              <boxGeometry args={[0.42, 0.36, 0.12]} />
              <meshStandardMaterial color={c2} roughness={0.85} />
            </mesh>
          ))}
          {/* Sleek Dark Legs */}
          {[
            [-1.28, -0.38],
            [1.28, -0.38],
            [1.28, 0.38],
            [-1.28, 1.15],
            [-0.52, 1.15],
          ].map(([lx, lz], idx) => (
            <mesh key={`leg-${idx}`} position={[lx, 0.05, lz]} castShadow>
              <cylinderGeometry args={[0.02, 0.015, 0.1, 10]} />
              <meshStandardMaterial color={c2} roughness={0.3} metalness={0.75} />
            </mesh>
          ))}
        </group>
      );

    case 'sofa_3seat':
      return (
        <group>
          <mesh position={[0, 0.23, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.15, 0.22, 0.88]} />
            <meshStandardMaterial color={c1} roughness={0.86} />
          </mesh>
          {[-0.68, 0, 0.68].map((x, i) => (
            <mesh key={i} position={[x, 0.39, 0.03]} castShadow receiveShadow>
              <boxGeometry args={[0.64, 0.13, 0.76]} />
              <meshStandardMaterial color={c1} roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[0, 0.57, -0.35]} castShadow receiveShadow>
            <boxGeometry args={[2.15, 0.54, 0.18]} />
            <meshStandardMaterial color={c1} roughness={0.88} />
          </mesh>
          <mesh position={[-1.02, 0.44, 0.02]} castShadow>
            <boxGeometry args={[0.14, 0.36, 0.88]} />
            <meshStandardMaterial color={c1} roughness={0.86} />
          </mesh>
          <mesh position={[1.02, 0.44, 0.02]} castShadow>
            <boxGeometry args={[0.14, 0.36, 0.88]} />
            <meshStandardMaterial color={c1} roughness={0.86} />
          </mesh>
          {[
            [-0.95, -0.35],
            [0.95, -0.35],
            [-0.95, 0.35],
            [0.95, 0.35],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.06, lz]} castShadow>
              <cylinderGeometry args={[0.02, 0.015, 0.12, 8]} />
              <meshStandardMaterial color={c2} roughness={0.35} metalness={0.6} />
            </mesh>
          ))}
        </group>
      );

    case 'armchair':
      return (
        <group>
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.76, 0.16, 0.74]} />
            <meshStandardMaterial color={c1} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.62, -0.3]} rotation={[-0.14, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.74, 0.48, 0.14]} />
            <meshStandardMaterial color={c1} roughness={0.62} />
          </mesh>
          {[-0.36, 0.36].map((x, i) => (
            <mesh key={i} position={[x, 0.5, 0]} castShadow>
              <boxGeometry args={[0.09, 0.24, 0.72]} />
              <meshStandardMaterial color={c1} roughness={0.65} />
            </mesh>
          ))}
          {[
            [-0.3, -0.28],
            [0.3, -0.28],
            [-0.3, 0.28],
            [0.3, 0.28],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.15, lz]} castShadow>
              <cylinderGeometry args={[0.022, 0.015, 0.3, 10]} />
              <meshStandardMaterial color={c2} roughness={0.3} metalness={0.7} />
            </mesh>
          ))}
        </group>
      );

    case 'coffee_table':
      return (
        <group>
          {/* Main Marble Oval/Rect Top */}
          <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.56, 0.56, 0.045, 32]} />
            <meshStandardMaterial color={c1} roughness={0.18} metalness={0.08} />
          </mesh>
          {/* Secondary Nested Small Table */}
          <mesh position={[0.48, 0.27, 0.24]} castShadow receiveShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.04, 28]} />
            <meshStandardMaterial color={c2} roughness={0.28} metalness={0.55} />
          </mesh>
          {/* Metallic Legs */}
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.36, 0.17, Math.sin(a) * 0.36]} castShadow>
                <cylinderGeometry args={[0.016, 0.016, 0.34, 10]} />
                <meshStandardMaterial color={c2} roughness={0.25} metalness={0.85} />
              </mesh>
            );
          })}
          <mesh position={[0.48, 0.13, 0.24]} castShadow>
            <cylinderGeometry args={[0.025, 0.08, 0.26, 16]} />
            <meshStandardMaterial color="#27292e" roughness={0.35} metalness={0.75} />
          </mesh>
          {/* Decorative Tray & Book */}
          <mesh position={[-0.12, 0.39, 0.05]} rotation={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.26, 0.03, 0.19]} />
            <meshStandardMaterial color="#3c4654" roughness={0.7} />
          </mesh>
        </group>
      );

    case 'dining_table':
      return (
        <group>
          {/* Table Top */}
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.055, 0.92]} />
            <meshStandardMaterial color={c1} roughness={0.4} metalness={0.05} />
          </mesh>
          {/* Table Legs */}
          {[
            [-0.68, -0.35],
            [0.68, -0.35],
            [-0.68, 0.35],
            [0.68, 0.35],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.36, lz]} castShadow>
              <boxGeometry args={[0.06, 0.72, 0.06]} />
              <meshStandardMaterial color={c1} roughness={0.45} />
            </mesh>
          ))}
          {/* 4 Dining Chairs */}
          {[
            [-0.42, -0.58, 0],
            [0.42, -0.58, 0],
            [-0.42, 0.58, Math.PI],
            [0.42, 0.58, Math.PI],
          ].map(([cx, cz, ry], i) => (
            <group key={i} position={[cx, 0, cz]} rotation={[0, ry, 0]}>
              <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.44, 0.05, 0.44]} />
                <meshStandardMaterial color={c2} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.68, -0.19]} castShadow>
                <boxGeometry args={[0.44, 0.42, 0.05]} />
                <meshStandardMaterial color={c2} roughness={0.8} />
              </mesh>
              {[
                [-0.18, -0.18],
                [0.18, -0.18],
                [-0.18, 0.18],
                [0.18, 0.18],
              ].map(([lx, lz], j) => (
                <mesh key={j} position={[lx, 0.22, lz]} castShadow>
                  <cylinderGeometry args={[0.015, 0.012, 0.44, 8]} />
                  <meshStandardMaterial color={c1} roughness={0.45} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      );

    case 'tv_console':
      return (
        <group>
          {/* Floating Low Console */}
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 0.36, 0.42]} />
            <meshStandardMaterial color={c1} roughness={0.42} metalness={0.06} />
          </mesh>
          {/* Drawer Lines */}
          {[-0.55, 0.55].map((x, i) => (
            <mesh key={i} position={[x, 0.3, 0.215]}>
              <boxGeometry args={[0.012, 0.32, 0.008]} />
              <meshStandardMaterial color="#1f1a16" roughness={0.7} />
            </mesh>
          ))}
          {/* 75-inch Ultra-Slim TV */}
          <mesh position={[0, 1.18, -0.12]} castShadow>
            <boxGeometry args={[1.68, 0.96, 0.035]} />
            <meshStandardMaterial color={c2} roughness={0.22} metalness={0.6} />
          </mesh>
          {/* Glossy Screen */}
          <mesh position={[0, 1.18, -0.098]}>
            <planeGeometry args={[1.62, 0.9]} />
            <meshPhysicalMaterial
              color="#0d1118"
              roughness={0.08}
              metalness={0.25}
              clearcoat={1}
            />
          </mesh>
        </group>
      );

    case 'bed_queen':
      return (
        <group>
          {/* Upholstered Bed Frame */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.95, 0.32, 2.15]} />
            <meshStandardMaterial color={c1} roughness={0.85} />
          </mesh>
          {/* Headboard */}
          <mesh position={[0, 0.68, -1.02]} castShadow receiveShadow>
            <boxGeometry args={[2.02, 1.12, 0.14]} />
            <meshStandardMaterial color={c1} roughness={0.85} />
          </mesh>
          {/* Mattress */}
          <mesh position={[0, 0.46, 0.02]} castShadow receiveShadow>
            <boxGeometry args={[1.82, 0.24, 2.0]} />
            <meshStandardMaterial color="#f6f4ef" roughness={0.92} />
          </mesh>
          {/* Duvet Blanket */}
          <mesh position={[0, 0.54, 0.28]} castShadow receiveShadow>
            <boxGeometry args={[1.86, 0.12, 1.46]} />
            <meshStandardMaterial color={c2} roughness={0.9} />
          </mesh>
          {/* Two Pillows */}
          {[-0.45, 0.45].map((x, i) => (
            <mesh key={i} position={[x, 0.64, -0.72]} rotation={[0.22, 0, 0]} castShadow>
              <boxGeometry args={[0.68, 0.16, 0.42]} />
              <meshStandardMaterial color="#faf8f5" roughness={0.9} />
            </mesh>
          ))}
        </group>
      );

    case 'nightstand':
      return (
        <group>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.5, 0.42, 0.42]} />
            <meshStandardMaterial color={c1} roughness={0.45} />
          </mesh>
          {[
            [-0.2, -0.16],
            [0.2, -0.16],
            [-0.2, 0.16],
            [0.2, 0.16],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.04, lz]} castShadow>
              <cylinderGeometry args={[0.015, 0.012, 0.08, 8]} />
              <meshStandardMaterial color="#2a2826" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
          {/* Bedside Table Lamp */}
          <mesh position={[0, 0.56, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, 0.14, 16]} />
            <meshStandardMaterial color="#d8cfc3" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 0.18, 20]} />
            <meshStandardMaterial
              color={c2}
              emissive={indoorLightsOn ? lightColor : '#000000'}
              emissiveIntensity={indoorLightsOn ? 1.1 : 0}
              roughness={0.7}
            />
          </mesh>
        </group>
      );

    case 'wardrobe':
      return (
        <group>
          <mesh position={[0, 1.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.8, 2.44, 0.58]} />
            <meshStandardMaterial color={c1} roughness={0.55} />
          </mesh>
          {[-0.45, 0, 0.45].map((x, i) => (
            <mesh key={i} position={[x, 1.22, 0.295]}>
              <boxGeometry args={[0.008, 2.4, 0.006]} />
              <meshStandardMaterial color="#8c8881" roughness={0.6} />
            </mesh>
          ))}
          {[-0.06, 0.06].map((x, i) => (
            <mesh key={i} position={[x, 1.15, 0.305]} castShadow>
              <boxGeometry args={[0.014, 0.65, 0.022]} />
              <meshStandardMaterial color={c2} roughness={0.25} metalness={0.85} />
            </mesh>
          ))}
        </group>
      );

    case 'bookshelf':
      return (
        <group>
          {/* Side Panels */}
          {[-0.68, 0.68].map((x, i) => (
            <mesh key={i} position={[x, 1.05, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.04, 2.1, 0.34]} />
              <meshStandardMaterial color={c1} roughness={0.48} />
            </mesh>
          ))}
          {/* Back Panel */}
          <mesh position={[0, 1.05, -0.16]} receiveShadow>
            <boxGeometry args={[1.38, 2.1, 0.02]} />
            <meshStandardMaterial color={c1} roughness={0.55} />
          </mesh>
          {/* 6 Horizontal Shelves + Decorative Books */}
          {[0.06, 0.46, 0.86, 1.26, 1.66, 2.06].map((y, idx) => (
            <group key={idx}>
              <mesh position={[0, y, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.34, 0.032, 0.33]} />
                <meshStandardMaterial color={c1} roughness={0.45} />
              </mesh>
              {idx > 0 && idx < 5 && (
                <mesh position={[-0.3 + (idx % 2) * 0.45, y + 0.14, 0]} castShadow>
                  <boxGeometry args={[0.38, 0.24, 0.22]} />
                  <meshStandardMaterial
                    color={idx % 2 === 0 ? c2 : '#64748b'}
                    roughness={0.8}
                  />
                </mesh>
              )}
            </group>
          ))}
        </group>
      );

    case 'floor_lamp':
      return (
        <group>
          <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.18, 0.2, 0.04, 24]} />
            <meshStandardMaterial color={c1} roughness={0.35} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.9, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.018, 1.76, 12]} />
            <meshStandardMaterial color={c1} roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0.18, 1.74, 0]} rotation={[0, 0, -Math.PI / 2.2]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.4, 10]} />
            <meshStandardMaterial color={c1} roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0.34, 1.62, 0]} castShadow>
            <sphereGeometry args={[0.14, 20, 20]} />
            <meshStandardMaterial
              color={c2}
              emissive={indoorLightsOn ? lightColor : '#000000'}
              emissiveIntensity={indoorLightsOn ? 1.8 : 0}
              roughness={0.35}
            />
          </mesh>
          {indoorLightsOn && (
            <pointLight
              position={[0.34, 1.5, 0]}
              color={lightColor}
              intensity={1.6}
              distance={6.5}
              decay={2}
            />
          )}
        </group>
      );

    case 'pendant_light':
      return (
        <group>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.6, 8]} />
            <meshStandardMaterial color="#333" metalness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.42, 0.026, 14, 48]} />
            <meshStandardMaterial
              color={c1}
              emissive={indoorLightsOn ? lightColor : '#000000'}
              emissiveIntensity={indoorLightsOn ? 1.4 : 0}
              roughness={0.25}
              metalness={0.8}
            />
          </mesh>
          {indoorLightsOn && (
            <pointLight
              position={[0, -0.15, 0]}
              color={lightColor}
              intensity={2.4}
              distance={9}
              decay={2}
            />
          )}
        </group>
      );

    case 'rug':
      return (
        <group>
          <mesh position={[0, 0.01, 0]} receiveShadow>
            <boxGeometry args={[2.75, 0.02, 1.95]} />
            <meshStandardMaterial color={c1} roughness={0.96} />
          </mesh>
          <mesh position={[0, 0.021, 0]} receiveShadow>
            <boxGeometry args={[2.45, 0.004, 1.65]} />
            <meshStandardMaterial color={c2} roughness={0.96} />
          </mesh>
          <mesh position={[0, 0.023, 0]} receiveShadow>
            <boxGeometry args={[2.32, 0.004, 1.52]} />
            <meshStandardMaterial color={c1} roughness={0.96} />
          </mesh>
        </group>
      );

    case 'plant_monstera':
    case 'plant_olive':
      return (
        <group>
          {/* Ceramic Pot */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.15, 0.44, 24]} />
            <meshStandardMaterial color={c2} roughness={0.62} />
          </mesh>
          {/* Soil */}
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.03, 18]} />
            <meshStandardMaterial color="#3c2f26" roughness={0.95} />
          </mesh>
          {/* Trunk / Stems */}
          <mesh position={[0, type === 'plant_olive' ? 0.92 : 0.68, 0]} castShadow>
            <cylinderGeometry
              args={[0.022, 0.034, type === 'plant_olive' ? 1.05 : 0.55, 10]}
            />
            <meshStandardMaterial color="#5c4632" roughness={0.85} />
          </mesh>
          {/* Foliage Clusters */}
          {[
            [0, type === 'plant_olive' ? 1.48 : 0.98, 0, 0.26],
            [0.18, type === 'plant_olive' ? 1.32 : 0.88, 0.14, 0.21],
            [-0.17, type === 'plant_olive' ? 1.36 : 0.9, -0.12, 0.22],
            [0.12, type === 'plant_olive' ? 1.18 : 0.78, -0.18, 0.19],
            [-0.14, type === 'plant_olive' ? 1.22 : 0.82, 0.16, 0.2],
          ].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} castShadow receiveShadow>
              <dodecahedronGeometry args={[r, 1]} />
              <meshStandardMaterial color={c1} roughness={0.78} />
            </mesh>
          ))}
        </group>
      );

    case 'wall_art':
      return (
        <group>
          {/* Slim Aluminum Frame */}
          <mesh castShadow>
            <boxGeometry args={[1.24, 0.86, 0.035]} />
            <meshStandardMaterial color={c2} roughness={0.35} metalness={0.7} />
          </mesh>
          {/* Textured Canvas */}
          <mesh position={[0, 0, 0.019]}>
            <planeGeometry args={[1.16, 0.78]} />
            <meshStandardMaterial color="#f2ede4" roughness={0.9} />
          </mesh>
          {/* Abstract Geometric Art Shapes */}
          <mesh position={[-0.22, 0.04, 0.022]}>
            <circleGeometry args={[0.24, 32]} />
            <meshStandardMaterial color={c1} roughness={0.85} />
          </mesh>
          <mesh position={[0.22, -0.06, 0.023]}>
            <planeGeometry args={[0.38, 0.44]} />
            <meshStandardMaterial color="#3c434d" roughness={0.88} />
          </mesh>
        </group>
      );

    default:
      return (
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 0.7, 0.7]} />
          <meshStandardMaterial color={c1} roughness={0.6} />
        </mesh>
      );
  }
};
