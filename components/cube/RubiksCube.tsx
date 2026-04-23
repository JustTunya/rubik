"use client";

import { useRef, useEffect, useCallback } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { useCubeStore, resolveMoveToGlobal } from "@/store/useCubeStore";
import type { Move } from "@/store/useCubeStore";
import Cubie from "./Cubie";
import { useCubeColors } from "@/hooks/useCubeColors";

/**
 * The main Rubik's Cube renderer.
 * Handles the Pivot Engine lifecycle:
 *   Select → Group → Animate → Unparent (math update) → Next
 */
export default function RubiksCube() {
  const cubies = useCubeStore((s) => s.cubies);
  const animating = useCubeStore((s) => s.animating);
  const moveQueue = useCubeStore((s) => s.moveQueue);
  const startAnimation = useCubeStore((s) => s.startAnimation);
  const finishAnimation = useCubeStore((s) => s.finishAnimation);
  const colors = useCubeColors();

  const pivotRef = useRef<THREE.Group>(null!);
  const cubeGroupRef = useRef<THREE.Group>(null!);
  const isProcessingRef = useRef(false);

  // ── The Pivot Engine: animate a face rotation via GSAP ──
  const executePivotRotation = useCallback(
    (move: Move) => {
      const state = useCubeStore.getState();
      
      // Resolve the logical move (e.g. "F") to a physical face (e.g. Z+)
      const faceDef = resolveMoveToGlobal(move.face, state.orientation);
      if (!faceDef) return;

      const { filterAxis, filterValue } = faceDef;
      
      const faceCubies = faceDef.isWholeCube
        ? state.cubies
        : state.cubies.filter(
            (c) => Math.round(c.position[filterAxis]) === filterValue
          );
      const faceCubieIds = new Set(faceCubies.map((c) => c.id));

      const pivot = pivotRef.current;
      const cubeGroup = cubeGroupRef.current;
      if (!pivot || !cubeGroup) return;

      // Reset pivot transform
      pivot.position.set(0, 0, 0);
      pivot.quaternion.identity();

      // Move matching cubies from cubeGroup into pivot
      const movedChildren: THREE.Object3D[] = [];
      const childrenToMove = cubeGroup.children.filter((child) => {
        const userData = child.userData as { cubieId?: string };
        return userData.cubieId && faceCubieIds.has(userData.cubieId);
      });

      for (const child of childrenToMove) {
        cubeGroup.remove(child);
        pivot.add(child);
        movedChildren.push(child);
      }

      // Calculate rotation angle
      const angle = move.clockwise
        ? faceDef.clockwiseAngle
        : -faceDef.clockwiseAngle;

      // Build target quaternion
      const targetQuat = new THREE.Quaternion().setFromAxisAngle(
        faceDef.axis,
        angle
      );

      // Determine animation speed
      const duration = state.isScrambling ? 0.08 : 0.22;

      // Animate the pivot rotation using GSAP
      const proxy = { t: 0 };
      const startQuat = new THREE.Quaternion().copy(pivot.quaternion);

      gsap.to(proxy, {
        t: 1,
        duration,
        ease: state.isScrambling ? "none" : "power2.out",
        onUpdate: () => {
          const current = new THREE.Quaternion().slerpQuaternions(
            startQuat,
            targetQuat,
            proxy.t
          );
          pivot.quaternion.copy(current);
        },
        onComplete: () => {
          // ── Unparent & Math: compute final world transforms ──
          const updatedCubies = state.cubies.map((cubie) => {
            if (!faceCubieIds.has(cubie.id)) return cubie;

            // Compute new position by rotating around axis
            const pos = new THREE.Vector3(...cubie.position);
            pos.applyAxisAngle(faceDef.axis, angle);
            const newPos: [number, number, number] = [pos.x, pos.y, pos.z];

            // Compute new quaternion
            const oldQuat = new THREE.Quaternion(...cubie.quaternion);
            const newQuat = new THREE.Quaternion()
              .multiplyQuaternions(targetQuat, oldQuat)
              .normalize();
            const newQuatArr: [number, number, number, number] = [
              newQuat.x,
              newQuat.y,
              newQuat.z,
              newQuat.w,
            ];

            return {
              ...cubie,
              position: newPos,
              quaternion: newQuatArr,
            };
          });

          // Move children back to cubeGroup
          for (const child of movedChildren) {
            pivot.remove(child);
            cubeGroup.add(child);
          }

          // Reset pivot rotation for the next move
          pivot.rotation.set(0, 0, 0);
          pivot.quaternion.identity();

          // Commit to store
          finishAnimation(updatedCubies);
          isProcessingRef.current = false;
        },
      });
    },
    [finishAnimation]
  );

  // ── Process the next move from the queue ──
  const processNextMove = useCallback(() => {
    if (isProcessingRef.current) return;

    const move = startAnimation();
    if (!move) {
      // Queue is empty — if we were scrambling, mark it done
      const state = useCubeStore.getState();
      if (state.isScrambling) {
        useCubeStore.setState({ isScrambling: false });
      }
      return;
    }

    isProcessingRef.current = true;
    executePivotRotation(move);
  }, [executePivotRotation, startAnimation]);

  // ── Watch for queue changes and process ──
  useEffect(() => {
    if (!animating && moveQueue.length > 0) {
      processNextMove();
    }
  }, [animating, moveQueue.length, processNextMove]);

  // We render the cubies declaratively from Zustand state.
  // During animation, the pivot ref handles the visual rotation,
  // and on completion the state is updated and cubies re-render at new positions.
  return (
    <group scale={0.6}>
      <group ref={cubeGroupRef}>
        {cubies.map((cubie) => (
          <group key={cubie.id} userData={{ cubieId: cubie.id }}>
            <Cubie 
              id={cubie.id} 
              position={cubie.position} 
              quaternion={cubie.quaternion} 
              colors={colors}
            />
          </group>
        ))}
      </group>
      <group ref={pivotRef} />
    </group>
  );
}
