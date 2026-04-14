"use client";

import dynamic from "next/dynamic";
import HUD from "@/components/ui/HUD";

// Dynamic import: SSR-incompatible R3F Canvas must only render on the client
const Scene = dynamic(() => import("@/components/cube/Scene"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-[#f5f5f5]">
      <div className="text-gray-400 text-sm font-mono animate-pulse">
        Loading Cube…
      </div>
    </div>
  ),
});

export default function Home() {
  return (
    <main className="relative w-full h-full bg-[#f5f5f5]">
      <Scene />
      <HUD />
    </main>
  );
}
