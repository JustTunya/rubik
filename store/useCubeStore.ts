import { create } from "zustand";
import * as THREE from "three";

export type FaceKey = "R" | "L" | "U" | "D" | "F" | "B" | "X" | "Y" | "Z";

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
  isWholeCube?: boolean;
}

export interface Orientation {
  front: [number, number, number];
  up: [number, number, number];
  timestamp: number;
  quiet?: boolean;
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


  orientation: Orientation;

  enqueueMove: (move: Move) => void;
  startAnimation: () => Move | null;
  finishAnimation: (updatedCubies: CubieState[]) => void;
  scramble: () => void;
  reset: () => void;
  checkSolved: () => void;
  startTimer: () => void;
  setOrientation: (front: [number, number, number], up: [number, number, number], quiet?: boolean) => void;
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
  orientation: Pick<Orientation, "front" | "up">
): FaceDefinition | null {
  const f = new THREE.Vector3(...orientation.front);
  const u = new THREE.Vector3(...orientation.up);
  const r = new THREE.Vector3().crossVectors(u, f); // Correct Right = Up x Front

  let targetVec: THREE.Vector3;
  let isWholeCube = false;
  switch (key) {
    case "F": targetVec = f.clone(); break;
    case "B": targetVec = f.clone().negate(); break;
    case "U": targetVec = u.clone(); break;
    case "D": targetVec = u.clone().negate(); break;
    case "R": targetVec = r.clone(); break;
    case "L": targetVec = r.clone().negate(); break;
    case "X": targetVec = r.clone(); isWholeCube = true; break;
    case "Y": targetVec = u.clone(); isWholeCube = true; break;
    case "Z": targetVec = f.clone(); isWholeCube = true; break;
    default: return null;
  }

  const def = getGlobalFaceDefFromVector([targetVec.x, targetVec.y, targetVec.z]);
  if (def && isWholeCube) def.isWholeCube = true;
  return def;
}

function snapPosition(pos: [number, number, number]): [number, number, number] {
  return [Math.round(pos[0]), Math.round(pos[1]), Math.round(pos[2])];
}

function snapQuaternion(qArr: [number, number, number, number]): [number, number, number, number] {
  const q = new THREE.Quaternion(...qArr);
  const m = new THREE.Matrix4().makeRotationFromQuaternion(q);
  const e = m.elements;
  
  // Snap columns 0, 1, 2 to basis vectors
  for (let i = 0; i < 3; i++) {
    const offset = i * 4;
    const x = e[offset], y = e[offset + 1], z = e[offset + 2];
    const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
    
    if (ax > ay && ax > az) { e[offset] = x > 0 ? 1 : -1; e[offset+1] = 0; e[offset+2] = 0; }
    else if (ay > ax && ay > az) { e[offset+1] = y > 0 ? 1 : -1; e[offset] = 0; e[offset+2] = 0; }
    else { e[offset+2] = z > 0 ? 1 : -1; e[offset] = 0; e[offset+1] = 0; }
  }
  
  const snappedQ = new THREE.Quaternion().setFromRotationMatrix(m);
  return [snappedQ.x, snappedQ.y, snappedQ.z, snappedQ.w];
}

export function getOrientationMatrix(cubies: CubieState[]): THREE.Matrix4 {
  const cx = cubies.find((c) => c.id === "1_0_0")?.position || [1, 0, 0];
  const cy = cubies.find((c) => c.id === "0_1_0")?.position || [0, 1, 0];
  const cz = cubies.find((c) => c.id === "0_0_1")?.position || [0, 0, 1];

  const m = new THREE.Matrix4();
  m.makeBasis(
    new THREE.Vector3(...cx),
    new THREE.Vector3(...cy),
    new THREE.Vector3(...cz)
  );
  return m;
}

function isCubeSolved(cubies: CubieState[]): boolean {
  const m = getOrientationMatrix(cubies);
  const mInv = m.clone().transpose();
  const qInv = new THREE.Quaternion().setFromRotationMatrix(mInv);

  for (const cubie of cubies) {
    const [ix, iy, iz] = cubie.id.split("_").map(Number);
    
    const p = new THREE.Vector3(...cubie.position).applyMatrix4(mInv);
    const px = Math.round(p.x), py = Math.round(p.y), pz = Math.round(p.z);
    
    // 1. Position must match
    if (px !== ix || py !== iy || pz !== iz) return false;

    // 2. Stickers must point in original world directions.
    const q = new THREE.Quaternion(...cubie.quaternion).premultiply(qInv);
    
    if (ix !== 0) {
      const v = new THREE.Vector3(ix, 0, 0).applyQuaternion(q);
      if (Math.abs(Math.round(v.x) - ix) > 0.1 || Math.abs(Math.round(v.y)) > 0.1 || Math.abs(Math.round(v.z)) > 0.1) return false;
    }
    if (iy !== 0) {
      const v = new THREE.Vector3(0, iy, 0).applyQuaternion(q);
      if (Math.abs(Math.round(v.x)) > 0.1 || Math.abs(Math.round(v.y) - iy) > 0.1 || Math.abs(Math.round(v.z)) > 0.1) return false;
    }
    if (iz !== 0) {
      const v = new THREE.Vector3(0, 0, iz).applyQuaternion(q);
      if (Math.abs(Math.round(v.x)) > 0.1 || Math.abs(Math.round(v.y)) > 0.1 || Math.abs(Math.round(v.z) - iz) > 0.1) return false;
    }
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
      timestamp: Date.now(),
    },

  setOrientation: (front, up, quiet) => set({ orientation: { front, up, timestamp: Date.now(), quiet } }),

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
        timestamp: Date.now(),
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
    const snapped = updatedCubies.map((c) => ({ 
      ...c, 
      position: snapPosition(c.position),
      quaternion: snapQuaternion(c.quaternion)
    }));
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
      orientation: { front: [0, 0, 1], up: [0, 1, 0], timestamp: Date.now() }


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
