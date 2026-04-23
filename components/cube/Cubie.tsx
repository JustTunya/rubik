"use client";

import { useRef, useMemo } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";

interface CubieProps {
  id: string;
  position: [number, number, number];
  quaternion: [number, number, number, number];
  colors: {
    right: string;
    left: string;
    up: string;
    down: string;
    front: string;
    back: string;
    black: string;
  };
}

/**
 * Shared sticker shape with rounded corners.
 */
const STICKER_SIZE = 0.85;
const STICKER_RADIUS = 0.1;
const stickerShape = new THREE.Shape();
stickerShape.moveTo(-STICKER_SIZE / 2 + STICKER_RADIUS, -STICKER_SIZE / 2);
stickerShape.lineTo(STICKER_SIZE / 2 - STICKER_RADIUS, -STICKER_SIZE / 2);
stickerShape.quadraticCurveTo(STICKER_SIZE / 2, -STICKER_SIZE / 2, STICKER_SIZE / 2, -STICKER_SIZE / 2 + STICKER_RADIUS);
stickerShape.lineTo(STICKER_SIZE / 2, STICKER_SIZE / 2 - STICKER_RADIUS);
stickerShape.quadraticCurveTo(STICKER_SIZE / 2, STICKER_SIZE / 2, STICKER_SIZE / 2 - STICKER_RADIUS, STICKER_SIZE / 2);
stickerShape.lineTo(-STICKER_SIZE / 2 + STICKER_RADIUS, STICKER_SIZE / 2);
stickerShape.quadraticCurveTo(-STICKER_SIZE / 2, STICKER_SIZE / 2, -STICKER_SIZE / 2, STICKER_SIZE / 2 - STICKER_RADIUS);
stickerShape.lineTo(-STICKER_SIZE / 2, -STICKER_SIZE / 2 + STICKER_RADIUS);
stickerShape.quadraticCurveTo(-STICKER_SIZE / 2, -STICKER_SIZE / 2, -STICKER_SIZE / 2 + STICKER_RADIUS, -STICKER_SIZE / 2);

/**
 * A single Rubik's Cube piece (cubie).
 * - The core is a slightly smaller black rounded box.
 * - Colored sticker planes are placed on the externally-facing sides based on initial position.
 */
export default function Cubie({ id, position, quaternion, colors }: CubieProps) {
  const groupRef = useRef<THREE.Group>(null!);

  // Parse the identity from the ID (starting coordinates)
  const [ix, iy, iz] = useMemo(() => id.split("_").map(Number), [id]);

  // Determine which faces are externally visible based on INITIAL position.
  const stickers = useMemo(() => {
    const result: {
      color: string;
      rotation: [number, number, number];
      offset: [number, number, number];
      radius: number;
    }[] = [];
    const d = 0.5; // distance from center (just outside the cube surface)

    if (ix === 1)
      result.push({
        color: colors.right,
        rotation: [0, Math.PI / 2, 0],
        offset: [d, 0, 0],
        radius: 0.45,
      });
    if (ix === -1)
      result.push({
        color: colors.left,
        rotation: [0, -Math.PI / 2, 0],
        offset: [-d, 0, 0],
        radius: 0.45,
      });
    if (iy === 1)
      result.push({
        color: colors.up,
        rotation: [-Math.PI / 2, 0, 0],
        offset: [0, d, 0],
        radius: 0.45,
      });
    if (iy === -1)
      result.push({
        color: colors.down,
        rotation: [Math.PI / 2, 0, 0],
        offset: [0, -d, 0],
        radius: 0.45,
      });
    if (iz === 1)
      result.push({
        color: colors.front,
        rotation: [0, 0, 0],
        offset: [0, 0, d],
        radius: 0.45,
      });
    if (iz === -1)
      result.push({
        color: colors.back,
        rotation: [0, Math.PI, 0],
        offset: [0, 0, -d],
        radius: 0.45,
      });

    return result;
  }, [ix, iy, iz, colors]);

  const q = useMemo(
    () => new THREE.Quaternion(...quaternion),
    [quaternion]
  );

  return (
    <group
      ref={groupRef}
      position={new THREE.Vector3(...position)}
      quaternion={q}
    >
      {/* Black cube body */}
      <RoundedBox 
        args={[0.99, 0.99, 0.99]} 
        radius={0.05} 
        smoothness={10}
      >
        <meshStandardMaterial 
          color={colors.black} 
          roughness={0.3} 
          metalness={0.9} 
        />
      </RoundedBox>

      {/* Colored sticker planes */}
      {stickers.map((sticker, i) => (
        <mesh
          key={i}
          position={sticker.offset}
          rotation={sticker.rotation}
        >
          <shapeGeometry args={[stickerShape]} />
          <meshStandardMaterial
            color={sticker.color}
            roughness={0.2}
            metalness={0.7}
            emissive={sticker.color}
            emissiveIntensity={0.03}
            side={THREE.FrontSide}
          />
        </mesh>
      ))}
    </group>
  );
}
