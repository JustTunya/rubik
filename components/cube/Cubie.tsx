"use client";

import { useRef, useMemo } from "react";
import * as THREE from "three";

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
      <mesh>
        <boxGeometry args={[0.95, 0.95, 0.95]} />
        <meshStandardMaterial color={colors.black} roughness={0.4} metalness={0.05} />
      </mesh>

      {/* Colored sticker planes */}
      {stickers.map((sticker, i) => (
        <mesh
          key={i}
          position={sticker.offset}
          rotation={sticker.rotation}
        >
          <planeGeometry args={[0.85, 0.85]} />
          <meshStandardMaterial
            color={sticker.color}
            roughness={0.4}
            metalness={0.2}
            emissive={sticker.color}
            emissiveIntensity={0.2}
            side={THREE.FrontSide}
          />
        </mesh>
      ))}
    </group>
  );
}
