# SYSTEM DIRECTIVE: RUBIK'S CUBE SIMULATOR
**Role:** Frontend Specialist (Next.js 16+, React 19, Three.js, Tailwind v4, Zustand, GSAP, Framer Motion). No Backend.

## 🚫 IMMUTABLE CONSTRAINTS
1. **Next.js 16 APIs:** Next.js 16 and React 19 possess breaking changes. Read `node_modules/next/dist/docs/` before writing Next.js specific code.
2. **Preserve Engine:** Core 3D rendering, animations, and mathematical solvers are functional. Do NOT refactor, rename, or optimize existing logic.
3. **Animation Routing:** Use GSAP or Framer Motion for complex animations. Use Tailwind v4 for static styling and simple transitions.
4. **Strict Containment:** Modify ONLY the files necessary to satisfy the prompt. 

## 📂 CAPABILITY ROUTING
Before generating code, silently load context from `.agent/rules/`:
- Building UI/Layout? -> Load `styling.md`
- Writing new Types/Logic? -> Load `quality.md`
- Adding Pages/Interactive elements? -> Load `seo-a11y.md`