"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { useCubeStore } from "@/store/useCubeStore";
import gsap from "gsap";
import * as THREE from "three";

/**
 * Controller that animates the main camera whenever the 
 * cube's logical orientation (Front/Up) changes.
 */
export default function CameraController() {
  const orientation = useCubeStore((s) => s.orientation);
  const { camera } = useThree();
  const prevOrientationRef = useRef(orientation);

  useEffect(() => {
    // Only animate if the orientation actually changed and is not a "quiet" update
    if (
      orientation.quiet ||
      (prevOrientationRef.current.front.join(",") === orientation.front.join(",") &&
       prevOrientationRef.current.up.join(",") === orientation.up.join(","))
    ) {
      prevOrientationRef.current = orientation;
      return;
    }

    const [fx, fy, fz] = orientation.front;
    const [ux, uy, uz] = orientation.up;

    const targetPos = new THREE.Vector3(fx, fy, fz).normalize().multiplyScalar(7);
    const targetUp = new THREE.Vector3(ux, uy, uz);

    // Animate Position and Up vector simultaneously
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(camera.up);

    gsap.to(camera.position, {
      x: targetPos.x,
      y: targetPos.y,
      z: targetPos.z,
      duration: 0.6,
      ease: "power2.inOut",
      onUpdate: () => {
        camera.lookAt(0, 0, 0);
      },
    });

    gsap.to(camera.up, {
      x: targetUp.x,
      y: targetUp.y,
      z: targetUp.z,
      duration: 0.6,
      ease: "power2.inOut",
    });

    prevOrientationRef.current = orientation;
  }, [orientation, camera]);

  return null;
}
