"use client";

import { useState, useEffect } from "react";
import { useCubeStore } from "@/store/useCubeStore";

/**
 * Millisecond-accurate timer display.
 * Starts on first user input, stops when cube is solved.
 */
export default function Timer() {
  const startTime = useCubeStore((s) => s.startTime);
  const endTime = useCubeStore((s) => s.endTime);
  const timerStarted = useCubeStore((s) => s.timerStarted);
  const hasScrambled = useCubeStore((s) => s.hasScrambled);
  const isSolved = useCubeStore((s) => s.isSolved);
  const moveCount = useCubeStore((s) => s.moveCount);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (timerStarted) {
      let rafId: number;
      const tick = () => {
        setNow(Date.now());
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }
  }, [timerStarted]);

  let elapsed = 0;
  if (timerStarted && startTime) {
    elapsed = now - startTime;
  } else if (startTime && endTime) {
    elapsed = endTime - startTime;
  }

  const display = formatTime(elapsed);

  return (
    <div className="flex flex-col items-center gap-1">
      <span
        className="font-mono text-4xl font-bold tracking-tight"
        style={{ color: isSolved && endTime ? "#009E60" : "#1a1a1a" }}
      >
        {display}
      </span>
      <span className="text-xs text-gray-400 font-mono uppercase tracking-widest">
        {!hasScrambled ? "Scramble to Play" : (moveCount > 0 ? `${moveCount} moves` : "Ready")}
      </span>
    </div>
  );
}

function formatTime(ms: number): string {
  if (ms < 0) ms = 0;
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const millis = ms % 1000;
  return `${minutes}:${seconds.toString().padStart(2, "0")}.${millis
    .toString()
    .padStart(3, "0")}`;
}
