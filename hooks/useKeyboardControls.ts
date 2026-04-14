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
      const validFaces: FaceKey[] = ["R", "L", "U", "D", "F", "B", "M", "E", "S"];

      if (validFaces.includes(key as FaceKey)) {
        e.preventDefault();
        const clockwise = !e.shiftKey; // Shift = counter-clockwise (prime)
        enqueueMove({ face: key as FaceKey, clockwise });
      } else if (key === "X" || key === "Y" || key === "Z") {
        e.preventDefault();
        // Shift + X/Y/Z could be counter-rotation, but for now we'll do 90 deg steps.
        // We'll call rotateOrientation multiple times for simplicity if needed, 
        // or just accept only positive 90 deg for now.
        useCubeStore.getState().rotateOrientation(key.toLowerCase() as "x" | "y" | "z");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enqueueMove]);
}
