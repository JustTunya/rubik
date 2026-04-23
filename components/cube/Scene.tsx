"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import RubiksCube from "./RubiksCube";
import OrientationMap from "./OrientationMap";
import CameraController from "./CameraController";

/**
 * R3F Canvas scene with lighting, controls, and the Rubik's Cube.
 * Includes a ViewCube Gizmo for orientation tracking.
 */
export default function Scene() {
  return (
    <Canvas
      camera={{ position: [4, 4, 4], fov: 45, near: 0.1, far: 100 }}
      style={{ width: "100%", height: "100%" }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => {
        gl.setClearColor("#f3f3f3");
        gl.toneMapping = 0; // NoToneMapping
      }}
    >
      {/* Ambient fill light */}
      <ambientLight intensity={6} />

      {/* Key light */}
      <directionalLight
        position={[10, 15, 10]}
        intensity={2}
        color={"#fdf8e1"}
      />

      {/* Fill light */}
      <directionalLight
        position={[-10, 10, -10]}
        intensity={0.1}
        color={"#fdf8e1"}
      />

      <RubiksCube />
      <CameraController />

      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        enableZoom={true}
        minDistance={3.5}
        maxDistance={12}
        makeDefault
      />

      <OrientationMap />
    </Canvas>
  );
}
