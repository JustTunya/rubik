"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useCubeStore } from "@/store/useCubeStore";
import Timer from "./Timer";
import { useKeyboardControls } from "@/hooks/useKeyboardControls";

const MOVE_KEYS = [
  { key: "R", label: "Right" },
  { key: "L", label: "Left" },
  { key: "U", label: "Up" },
  { key: "D", label: "Down" },
  { key: "F", label: "Front" },
  { key: "B", label: "Back" },
  { key: "M", label: "Middle" },
  { key: "E", label: "Equator" },
  { key: "S", label: "Standing" },
];

const ROTATION_KEYS = [
  { key: "X", label: "Flip (X)" },
  { key: "Y", label: "Turn (Y)" },
  { key: "Z", label: "Slide (Z)" },
];

/**
 * Heads-Up Display overlay.
 * Contains timer, scramble/reset buttons, keyboard legend, and solved celebration.
 */
export default function HUD() {
  // Activate keyboard controls
  useKeyboardControls();

  const scramble = useCubeStore((s) => s.scramble);
  const reset = useCubeStore((s) => s.reset);
  const isSolved = useCubeStore((s) => s.isSolved);
  const isScrambling = useCubeStore((s) => s.isScrambling);
  const endTime = useCubeStore((s) => s.endTime);
  const startTime = useCubeStore((s) => s.startTime);
  const moveCount = useCubeStore((s) => s.moveCount);

  const history = useCubeStore((s) => s.history);

  const justSolved = isSolved && endTime !== null && moveCount > 0;

  return (
    <div className="absolute inset-0 pointer-events-none z-10">
      {/* ── Top Bar: Timer ── */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 pointer-events-auto flex flex-col items-center gap-4">
        <motion.div
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="px-8 py-4 bg-base-100 border border-base-200 rounded-2xl shadow-lg/10"
        >
          <Timer />
        </motion.div>
      </div>

      {/* ── Bottom Bar: Buttons ── */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-auto flex gap-3">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={scramble}
          disabled={isScrambling}
          className="bg-foreground text-background px-6 py-3 rounded-xl font-semibold text-sm 
                     shadow-lg/10 hover:bg-base-900 transition-colors disabled:opacity-50
                     disabled:cursor-not-allowed cursor-pointer"
        >
          {isScrambling ? "Scrambling…" : "Scramble"}
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={reset}
          className="bg-base-100 text-foreground px-6 py-3 rounded-xl font-semibold text-sm 
                     shadow-lg/10 border border-base-200 hover:bg-base-200 transition-colors cursor-pointer"
        >
          Reset
        </motion.button>
      </div>

      {/* ── Right Side: Stats & Controls ── */}
      <div className="absolute bottom-6 right-6 pointer-events-none flex flex-col gap-4 w-60">
        {/* Move History */}
        <AnimatePresence>
          {history.length > 0 && (
            <motion.div
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 40, opacity: 0 }}
              className="bg-base-100/90 backdrop-blur-md rounded-xl p-4 shadow-lg/10 border border-base-200 pointer-events-auto h-64 flex flex-col"
            >
              <p className="text-[11px] uppercase tracking-widest text-base-500 mb-3 font-bold">
                Solve History
              </p>
              <div className="flex flex-wrap gap-1.5 overflow-y-auto no-scrollbar pr-1">
                {history.map((move, i) => (
                  <span 
                    key={i} 
                    className="font-mono text-[10px] font-bold text-blue-600 bg-blue-50/50 px-1.5 py-0.5 rounded border border-blue-100/30"
                  >
                    {move}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Keyboard Legend */}
        <motion.div
          initial={{ x: 40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.4, type: "spring", stiffness: 200 }}
          className="bg-base-100/90 backdrop-blur-md rounded-xl p-4 shadow-lg/10 border border-base-200 pointer-events-auto h-64 flex flex-col"
        >
          <p className="text-[11px] uppercase tracking-widest text-base-500 mb-2 font-bold">
            Controls
          </p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 overflow-y-auto no-scrollbar">
            {MOVE_KEYS.map(({ key, label }) => (
              <div key={key} className="flex items-center gap-2 text-xs">
                <kbd className="bg-base-200 text-base-700 px-1 py-0.5 rounded text-[10px] font-mono font-bold min-w-5 text-center border border-base-200">
                  {key}
                </kbd>
                <span className="text-base-600 text-[10px] tracking-wider truncate">{label}</span>
              </div>
            ))}
            {ROTATION_KEYS.map(({ key, label }) => (
              <div key={key} className="flex items-center gap-2 text-xs">
                <kbd className="bg-base-200 text-base-700 px-1 py-0.5 rounded text-[10px] font-mono font-bold min-w-5 text-center border border-base-200">
                  {key}
                </kbd>
                <span className="text-base-600 text-[10px] tracking-wider truncate text-nowrap">{label}</span>
              </div>
            ))}
          </div>
          
          <div className="mt-auto pt-3 border-t border-base-200">
            <p className="text-[10px] text-base-600 tracking-wider leading-none">
              <kbd className="bg-base-200 px-1 rounded text-[10px] border border-base-300">Shift</kbd> = CCW
            </p>
          </div>
        </motion.div>
      </div>

      {/* ── Solved Celebration ── */}
      <AnimatePresence>
        {justSolved && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-auto"
          >
            <div className="bg-base-100/75 backdrop-blur-lg rounded-3xl px-8 py-6 shadow-2xl/10 border-[1.5px] border-base-100 text-center max-w-sm">
              <motion.div
                initial={{ rotate: -10 }}
                animate={{ rotate: 10 }}
                transition={{
                  repeat: Infinity,
                  repeatType: "reverse",
                  duration: 0.3,
                }}
                className="text-6xl mb-4"
              >
                🎉
              </motion.div>
              <h2 className="text-2xl font-bold text-foreground mb-2">Congratulations!</h2>
              <p className="text-base-600 text-sm font-medium mb-4 leading-tight">
                {(startTime && endTime)
                  ? `Time: ${formatTimeDisplay(endTime - startTime)}`
                  : ""}
                <br />
                {moveCount} moves
              </p>
              <button
                onClick={scramble}
                className="bg-gray-900 text-white px-6 py-2.5 rounded-xl font-semibold 
                           text-sm hover:bg-gray-800 transition-colors cursor-pointer"
              >
                Play Again
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function formatTimeDisplay(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const millis = ms % 1000;
  return `${minutes}:${seconds.toString().padStart(2, "0")}.${millis
    .toString()
    .padStart(3, "0")}`;
}
