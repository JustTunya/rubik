---
trigger: glob
globs: **/*.tsx
---

# Styling & UI Architecture

## Directives
- **Tailwind Exclusive:** Use Tailwind CSS utility classes exclusively for all styling. Do not write custom CSS in `.css` files unless implementing complex keyframe animations that Tailwind cannot handle natively.
- **Mobile-First:** Always structure responsive design starting with the base (mobile) class, progressing to `md:`, `lg:`, and `xl:`.
- **Component Abstraction:** If a specific combination of Tailwind classes (e.g., a button or card style) is repeated more than twice, extract it into a dedicated reusable React component. Do not use Tailwind's `@apply` directive.
- **Color Variables:** Utilize Tailwind's CSS variables for colors (e.g., `bg-background`, `text-foreground`) to natively support dark/light mode switching. 
- **Z-Index Management:** Keep z-index values low and deliberate (e.g., `z-10`, `z-50`). UI overlays must sit cleanly above the Three.js canvas without arbitrary `z-[9999]` hacks.