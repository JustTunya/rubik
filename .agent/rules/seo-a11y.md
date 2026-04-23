---
trigger: glob
globs: app/**/*.tsx, **/components/UI/**/*.tsx
---

# SEO & Accessibility Standards

## Directives
- **Next.js Metadata:** Every new `page.tsx` must export a Next.js `metadata` object containing at least a `title` and `description`.
- **Semantic HTML:** Do not use `<div>` for everything. Use semantic HTML5 elements (`<main>`, `<section>`, `<nav>`, `<button>`) for all non-canvas UI.
- **Accessibility (a11y):** All interactive UI elements must be keyboard navigable. Provide explicit `aria-label` attributes for icon-only buttons. 
- **Focus States:** Ensure visible focus rings using Tailwind (`focus-visible:ring-2 focus-visible:ring-blue-500`) for all clickable elements overlaid on the 3D canvas.
- **Images:** Any static images added to the UI must use the `next/image` component with descriptive `alt` text.