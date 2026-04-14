import { create } from "zustand";
import * as THREE from "three";

export type FaceKey = "R" | "L" | "U" | "D" | "F" | "B" | "M" | "E" | "S";

export interface CubieState {
  id: string;
  position: [number, number, number];
  quaternion: [number, number, number, number]; // x, y, z, w
}

export interface Move {
  face: FaceKey;
  clockwise: boolean; 
}

export interface FaceDefinition {
  axis: THREE.Vector3;
  filterAxis: 0 | 1 | 2;
  filterValue: number;
  clockwiseAngle: number;
}

export interface CubeStore {
  cubies: CubieState[];
  initialCubies: CubieState[];

  animating: boolean;
  currentMove: Move | null;
  moveQueue: Move[];

  isSolved: boolean;
  isScrambling: boolean;
  moveCount: number;
  timerStarted: boolean;
  startTime: number | null;
  endTime: number | null;
  hasScrambled: boolean;
  history: string[];


  orientation: {
    front: [number, number, number];
    up: [number, number, number];
  };

  enqueueMove: (move: Move) => void;
  startAnimation: () => Move | null;
  finishAnimation: (updatedCubies: CubieState[]) => void;
  scramble: () => void;
  reset: () => void;
  checkSolved: () => void;
  startTimer: () => void;
  setOrientation: (front: [number, number, number], up: [number, number, number]) => void;
  rotateOrientation: (axis: "x" | "y" | "z") => void;
}

// ───────────────────────────────────────────────────────────
// Helpers
// ───────────────────────────────────────────────────────────

function buildInitialCubies(): CubieState[] {
  const cubies: CubieState[] = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        if (x === 0 && y === 0 && z === 0) continue;
        cubies.push({
          id: `${x}_${y}_${z}`,
          position: [x, y, z],
          quaternion: [0, 0, 0, 1],
        });
      }
    }
  }
  return cubies;
}

export function getGlobalFaceDefFromVector(
  vec: [number, number, number]
): FaceDefinition | null {
  const [x, y, z] = vec;
  // Use a small epsilon for float comparison
  if (x > 0.9) return { axis: new THREE.Vector3(1, 0, 0), filterAxis: 0 as 0|1|2, filterValue: 1, clockwiseAngle: -Math.PI / 2 };
  if (x < -0.9) return { axis: new THREE.Vector3(1, 0, 0), filterAxis: 0 as 0|1|2, filterValue: -1, clockwiseAngle: Math.PI / 2 };
  if (y > 0.9) return { axis: new THREE.Vector3(0, 1, 0), filterAxis: 1 as 0|1|2, filterValue: 1, clockwiseAngle: -Math.PI / 2 };
  if (y < -0.9) return { axis: new THREE.Vector3(0, 1, 0), filterAxis: 1 as 0|1|2, filterValue: -1, clockwiseAngle: Math.PI / 2 };
  if (z > 0.9) return { axis: new THREE.Vector3(0, 0, 1), filterAxis: 2 as 0|1|2, filterValue: 1, clockwiseAngle: -Math.PI / 2 };
  if (z < -0.9) return { axis: new THREE.Vector3(0, 0, 1), filterAxis: 2 as 0|1|2, filterValue: -1, clockwiseAngle: Math.PI / 2 };
  return null;
}


export function resolveMoveToGlobal(
  key: FaceKey,
  orientation: { front: [number, number, number]; up: [number, number, number] }
): FaceDefinition | null {
  const f = new THREE.Vector3(...orientation.front);
  const u = new THREE.Vector3(...orientation.up);
  const r = new THREE.Vector3().crossVectors(u, f); // Correct Right = Up x Front

  // M follows L, E follows D, S follows F
  if (key === "M") {
    const lDef = resolveMoveToGlobal("L", orientation);
    return lDef ? { ...lDef, filterValue: 0 } : null;
  }
  if (key === "E") {
    const dDef = resolveMoveToGlobal("D", orientation);
    return dDef ? { ...dDef, filterValue: 0 } : null;
  }
  if (key === "S") {
    const fDef = resolveMoveToGlobal("F", orientation);
    return fDef ? { ...fDef, filterValue: 0 } : null;
  }

  let targetVec: THREE.Vector3;
  switch (key) {
    case "F": targetVec = f.clone(); break;
    case "B": targetVec = f.clone().negate(); break;
    case "U": targetVec = u.clone(); break;
    case "D": targetVec = u.clone().negate(); break;
    case "R": targetVec = r.clone(); break;
    case "L": targetVec = r.clone().negate(); break;
    default: return null;
  }

  return getGlobalFaceDefFromVector([targetVec.x, targetVec.y, targetVec.z]);
}

function snapPosition(pos: [number, number, number]): [number, number, number] {
  return [Math.round(pos[0]), Math.round(pos[1]), Math.round(pos[2])];
}

function isCubeSolved(cubies: CubieState[]): boolean {
  const identityQuat = new THREE.Quaternion(0, 0, 0, 1);
  const epsilon = 0.05;
  for (const cubie of cubies) {
    const [ix, iy, iz] = cubie.id.split("_").map(Number);
    const [px, py, pz] = cubie.position;
    if (Math.round(px) !== ix || Math.round(py) !== iy || Math.round(pz) !== iz) return false;
    const q = new THREE.Quaternion(...cubie.quaternion);
    const dot = q.dot(identityQuat);
    if (Math.abs(Math.abs(dot) - 1) > epsilon) return false;
  }
  return true;
}

function generateScramble(length: number): Move[] {
  const faces: FaceKey[] = ["R", "L", "U", "D", "F", "B"];
  const moves: Move[] = [];
  let lastFace: FaceKey | null = null;
  for (let i = 0; i < length; i++) {
    let face: FaceKey;
    do { face = faces[Math.floor(Math.random() * faces.length)]; } while (face === lastFace);
    lastFace = face;
    moves.push({ face, clockwise: Math.random() > 0.5 });
  }
  return moves;
}

function updateHistory(history: string[], move: Move): string[] {
  const notation = move.clockwise ? move.face : `${move.face}'`;
  if (history.length === 0) return [notation];

  const last = history[history.length - 1];
  const lastFace = last[0];
  const lastModifier = last.slice(1); // '', "'", or "2"

  if (lastFace === move.face) {
    // Collapse logic
    if (move.clockwise) {
        if (lastModifier === "") return [...history.slice(0, -1), `${move.face}2`];
        if (lastModifier === "'") return history.slice(0, -1); // Cancel out
        if (lastModifier === "2") return [...history.slice(0, -1), `${move.face}'`];
    } else {
        if (lastModifier === "'") return [...history.slice(0, -1), `${move.face}2`];
        if (lastModifier === "") return history.slice(0, -1); // Cancel out
        if (lastModifier === "2") return [...history.slice(0, -1), `${move.face}`];
    }
  }

  return [...history, notation];
}


// ───────────────────────────────────────────────────────────
// Store
// ───────────────────────────────────────────────────────────

const initialCubies = buildInitialCubies();

export const useCubeStore = create<CubeStore>((set, get) => ({
  cubies: buildInitialCubies(),
  initialCubies: initialCubies,
  animating: false,
  currentMove: null,
  moveQueue: [],
  isSolved: true,
  isScrambling: false,
  moveCount: 0,
  timerStarted: false,
  startTime: null,
  endTime: null,
  hasScrambled: false,
  history: [],


  orientation: {
    front: [0, 0, 1], // Default Z+
    up: [0, 1, 0],    // Default Y+
  },

  setOrientation: (front, up) => set({ orientation: { front, up } }),

  rotateOrientation: (axis: "x" | "y" | "z") => {
    const { orientation } = get();
    const f = new THREE.Vector3(...orientation.front);
    const u = new THREE.Vector3(...orientation.up);
    const r = new THREE.Vector3().crossVectors(u, f);

    const nextF = f.clone();
    const nextU = u.clone();

    if (axis === "x") {
      // Rotate around the Right axis (F -> U, U -> B)
      nextF.copy(u);
      nextU.copy(f).negate();
    } else if (axis === "y") {
      // Rotate around the Up axis (F -> L, B -> R)
      nextF.copy(r).negate();
      // Up stays the same
    } else if (axis === "z") {
      // Rotate around the Front axis (U -> R, R -> D)
      nextU.copy(r);
      // Front stays the same
    }

    set({
      orientation: {
        front: [
          Math.round(nextF.x),
          Math.round(nextF.y),
          Math.round(nextF.z),
        ] as [number, number, number],
        up: [
          Math.round(nextU.x),
          Math.round(nextU.y),
          Math.round(nextU.z),
        ] as [number, number, number],
      },
    });
  },

  enqueueMove: (move: Move) => {
    const state = get();
    if (state.isScrambling || (state.isSolved && state.animating)) return;
    if (!state.timerStarted && state.hasScrambled) {
      set({ timerStarted: true, startTime: Date.now(), isSolved: false });
    }
    set((s) => ({ moveQueue: [...s.moveQueue, move] }));
  },

  startAnimation: () => {
    const state = get();
    if (state.animating || state.moveQueue.length === 0) return null;
    const [nextMove, ...rest] = state.moveQueue;
    set({ animating: true, currentMove: nextMove, moveQueue: rest });
    return nextMove;
  },

  finishAnimation: (updatedCubies: CubieState[]) => {
    const snapped = updatedCubies.map((c) => ({ ...c, position: snapPosition(c.position) }));
    const solved = isCubeSolved(snapped);
    const state = get();
    const isFinishedScrambling = state.isScrambling && state.moveQueue.length === 0;
    set({
      cubies: snapped,
      animating: false,
      currentMove: null,
      moveCount: state.isScrambling ? state.moveCount : state.moveCount + 1,
      isSolved: solved,
      isScrambling: isFinishedScrambling ? false : state.isScrambling,
      history: (state.isScrambling || !state.timerStarted) 
        ? state.history 
        : state.currentMove 
          ? updateHistory(state.history, state.currentMove) 
          : state.history,
      ...(solved && state.timerStarted ? { endTime: Date.now(), timerStarted: false } : {}),
    });

  },

  scramble: () => {
    set({
      isScrambling: true,
      isSolved: false,
      moveCount: 0,
      timerStarted: false,
      startTime: null,
      endTime: null,
      hasScrambled: true,
      history: [],
      moveQueue: generateScramble(25),


    });
  },

  reset: () => {
    set({
      cubies: buildInitialCubies(),
      animating: false,
      currentMove: null,
      moveQueue: [],
      isSolved: true,
      isScrambling: false,
      moveCount: 0,
      timerStarted: false,
      startTime: null,
      endTime: null,
      hasScrambled: false,
      history: [],
      orientation: { front: [0, 0, 1], up: [0, 1, 0] }


    });
  },

  checkSolved: () => {
    const state = get();
    const solved = isCubeSolved(state.cubies);
    if (solved && state.timerStarted) {
      set({ isSolved: true, endTime: Date.now(), timerStarted: false });
    } else {
      set({ isSolved: solved });
    }
  },

  startTimer: () => {
    if (get().hasScrambled) {
      set({ timerStarted: true, startTime: Date.now(), endTime: null });
    }
  },
}));
