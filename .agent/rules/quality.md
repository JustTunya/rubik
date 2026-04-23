---
trigger: glob
globs: **/*.{ts,tsx}
---

# General Code Quality

## Directives
- **TypeScript:** Apply strict typing to all *new* functions and components. Use interfaces for props. If modifying existing files with loose types, do not rewrite the entire file to fix types unless it directly relates to the current task.
- **Function Size:** Keep new UI components and utility functions small and focused on a single responsibility.
- **Imports:** Organize imports logically: React/Next.js native imports first, followed by third-party libraries (Three.js, Zustand), followed by internal absolute imports (`@/components/...`), and finally relative imports.
- **Comments:** Write code that explains itself through clear variable naming. Only use comments to explain *why* a specific, non-obvious approach was taken, never *what* the code is doing.