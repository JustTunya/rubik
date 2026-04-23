"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import * as THREE from "three";
import { useCubeStore, getOrientationMatrix, resolveMoveToGlobal } from "@/store/useCubeStore";
import gsap from "gsap";
import { useCubeColors } from "@/hooks/useCubeColors";

/**
 * A mini 3x3 cube that acts as an orientation map and navigation tool.
 */
export default function MiniCubeMap({ 
  opacity = 1.0, 
  mainCamera 
}: { 
  opacity?: number, 
  mainCamera: THREE.Camera 
}) {
  const setOrientation = useCubeStore((s) => s.setOrientation);
  const orientation = useCubeStore((s) => s.orientation);
  const cubiesState = useCubeStore((s) => s.cubies);
  const currentMove = useCubeStore((s) => s.currentMove);
  const isScrambling = useCubeStore((s) => s.isScrambling);
  const colors = useCubeColors();

  const orientationMatrix = useMemo(() => getOrientationMatrix(cubiesState), [cubiesState]);
  const groupQuat = useMemo(() => new THREE.Quaternion().setFromRotationMatrix(orientationMatrix), [orientationMatrix]);

  const groupRef = useRef<THREE.Group>(null!);

  useEffect(() => {
    if (groupRef.current && !currentMove) {
      groupRef.current.quaternion.copy(groupQuat);
    }
  }, [groupQuat, currentMove]);

  useEffect(() => {
    if (!currentMove || !groupRef.current) return;
    
    const faceDef = resolveMoveToGlobal(currentMove.face, orientation);
    if (!faceDef || !faceDef.isWholeCube) return;

    const angle = currentMove.clockwise ? faceDef.clockwiseAngle : -faceDef.clockwiseAngle;
    const targetQuat = new THREE.Quaternion().setFromAxisAngle(faceDef.axis, angle);
    
    const startQuat = groupRef.current.quaternion.clone();
    const finalQuat = new THREE.Quaternion().multiplyQuaternions(targetQuat, startQuat).normalize();

    const duration = isScrambling ? 0.08 : 0.22;
    const proxy = { t: 0 };

    gsap.to(proxy, {
      t: 1,
      duration,
      ease: isScrambling ? "none" : "power2.out",
      onUpdate: () => {
        groupRef.current.quaternion.slerpQuaternions(startQuat, finalQuat, proxy.t);
      },
      onComplete: () => {
        groupRef.current.quaternion.copy(finalQuat);
      }
    });
  }, [currentMove, orientation, isScrambling]);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const snapToFace = (pos: THREE.Vector3) => {
    const target = pos.clone().normalize().multiplyScalar(7);
    gsap.to(mainCamera.position, {
      x: target.x,
      y: target.y,
      z: target.z,
      duration: 0.5,
      ease: "power2.inOut",
      onUpdate: () => mainCamera.lookAt(0, 0, 0),
    });
  };

  const handleDoubleClick = (dir: [number, number, number]) => {
    const nextFront = new THREE.Vector3(...dir);
    const currentFront = new THREE.Vector3(...orientation.front);
    const currentUp = new THREE.Vector3(...orientation.up);

    let nextUp: THREE.Vector3;

    if (Math.abs(nextFront.dot(currentUp)) < 0.1) {
      nextUp = currentUp;
    } else {
      if (nextFront.dot(currentUp) > 0.9) {
        nextUp = currentFront.clone().negate();
      } else {
        nextUp = currentFront.clone();
      }
    }

    setOrientation(
      [Math.round(nextFront.x), Math.round(nextFront.y), Math.round(nextFront.z)],
      [Math.round(nextUp.x), Math.round(nextUp.y), Math.round(nextUp.z)],
      true // QUIET: do not move camera position
    );
  };

  const cubies = useMemo(() => {
    const result = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue;
          result.push({ x, y, z });
        }
      }
    }
    return result;
  }, []);

  return (
    <>
      <group scale={22} ref={groupRef}>
      {cubies.map(({ x, y, z }) => {
        const id = `${x}${y}${z}`;
        const isHovered = hoveredId === id;
        const pieceOpacity = isHovered ? 1.0 : opacity;

        return (
          <mesh 
            key={id} 
            position={[x, y, z]}
            onPointerEnter={(e) => {
              e.stopPropagation();
              setHoveredId(id);
              document.body.style.cursor = "pointer";
            }}
            onPointerLeave={(e) => {
              e.stopPropagation();
              setHoveredId(null);
              document.body.style.cursor = "auto";
            }}
            onClick={(e) => {
              e.stopPropagation();
              const localDir = new THREE.Vector3(x, y, z);
              const worldDir = localDir.clone().applyMatrix4(orientationMatrix);
              const worldDirArr: [number, number, number] = [
                Math.round(worldDir.x),
                Math.round(worldDir.y),
                Math.round(worldDir.z)
              ];
              
              if (e.detail === 1) {
                // Delay single-click behavior to see if it's a double-click
                clickTimeoutRef.current = setTimeout(() => {
                  snapToFace(worldDir);
                  clickTimeoutRef.current = null;
                }, 200);
              } else if (e.detail === 2) {
                // Cancel single-click and do double-click behavior
                if (clickTimeoutRef.current) {
                  clearTimeout(clickTimeoutRef.current);
                  clickTimeoutRef.current = null;
                }
                const isCenter = worldDirArr.filter(v => v === 0).length === 2;
                if (isCenter) {
                  handleDoubleClick(worldDirArr);
                }
              }
            }}
          >
            <boxGeometry args={[0.92, 0.92, 0.92]} />
            <meshBasicMaterial color="#222222" transparent opacity={pieceOpacity} />
            
            {x === 1 && <Sticker position={[0.465, 0, 0]} rotation={[0, Math.PI / 2, 0]} color={colors.right} opacity={pieceOpacity} />}
            {x === -1 && <Sticker position={[-0.465, 0, 0]} rotation={[0, -Math.PI / 2, 0]} color={colors.left} opacity={pieceOpacity} />}
            {y === 1 && <Sticker position={[0, 0.465, 0]} rotation={[-Math.PI / 2, 0, 0]} color={colors.up} opacity={pieceOpacity} />}
            {y === -1 && <Sticker position={[0, -0.465, 0]} rotation={[Math.PI / 2, 0, 0]} color={colors.down} opacity={pieceOpacity} />}
            {z === 1 && <Sticker position={[0, 0, 0.465]} rotation={[0, 0, 0]} color={colors.front} opacity={pieceOpacity} />}
            {z === -1 && <Sticker position={[0, 0, -0.465]} rotation={[0, Math.PI, 0]} color={colors.back} opacity={pieceOpacity} />}

          </mesh>
        );
      })}
      </group>

      <group scale={22}>
        <group 
          position={[
            orientation.front[0] * 1.475,
            orientation.front[1] * 1.475,
            orientation.front[2] * 1.475
          ]}
          quaternion={new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 0, 1),
            new THREE.Vector3(...orientation.front)
          )}
        >
          <mesh>
            <ringGeometry args={[0.2, 0.35, 16]} />
            <meshBasicMaterial color="white" transparent opacity={opacity} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
    </>
  );
}

function Sticker({ position, rotation, color, opacity }: { position: [number, number, number], rotation: [number, number, number], color: string, opacity: number }) {
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[0.78, 0.78]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} />
    </mesh>
  );
}
