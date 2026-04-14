"use client";

import { useState } from "react";
import { GizmoHelper } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import MiniCubeMap from "./MiniCubeMap";

/**
 * A standalone orientation indicator that renders 
 * our custom MiniCubeMap in the corner.
 */
export default function OrientationMap() {
  const [hovered, setHovered] = useState(false);
  const { camera: mainCamera } = useThree();

  return (
    <GizmoHelper
      alignment="bottom-left"
      margin={[80, 80]}
      renderOrder={100}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <ambientLight intensity={1.5} />
      <pointLight position={[5, 5, 5]} intensity={1.0} />
      <MiniCubeMap opacity={hovered ? 1.0 : 0.4} mainCamera={mainCamera} />
    </GizmoHelper>
  );
}
