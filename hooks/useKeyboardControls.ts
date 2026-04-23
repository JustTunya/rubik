"use client";

import { useEffect } from "react";
import { useCubeStore } from "@/store/useCubeStore";
import type { FaceKey } from "@/store/useCubeStore";

/**
 * Keyboard input handler for Singmaster notation.
 * Maps R, L, U, D, F, B keys to face moves.
 * Shift modifier = counter-clockwise (prime moves).
 */
export function useKeyboardControls() {
  const enqueueMove = useCubeStore((s) => s.enqueueMove);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const key = e.key.toUpperCase();
      const validFaces: FaceKey[] = ["R", "L", "U", "D", "F", "B", "X", "Y", "Z"];

      if (validFaces.includes(key as FaceKey)) {
        e.preventDefault();
        const clockwise = !e.shiftKey; // Shift = counter-clockwise (prime)
        enqueueMove({ face: key as FaceKey, clockwise });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enqueueMove]);
}
