# UI Kit Gemini — Workspace Guidelines

This repository is a project-scoped Gemini + Antigravity UI design kit. All skills, tools, and design system definitions are installed locally inside this repository.

## Design System Source of Truth

- **Primary spec:** `DESIGN.md` (*Atmospheric Glass* starter theme from `google-labs-code/design.md`).
- **Token exports:** `design_tokens.json` (DTCG format) and `tailwind.config.js` (Tailwind CSS v3 theme extension).
- Treat `DESIGN.md` as the visual identity source of truth for colors, typography, spacing, radii, elevation, and glassmorphism surface treatments.
- Whenever `DESIGN.md` is modified, validate tokens and WCAG contrast ratios with:
  ```bash
  npm run design:lint
  ```
- Compare revisions of the design spec with:
  ```bash
  npm run design:diff DESIGN.md <other-design.md>
  ```

## Installed Workspace Skills (`.agents/skills/`)

Antigravity automatically discovers all 30 project-scoped skills under `.agents/skills/`. Use them proactively according to the task:

- **Gemini Design & Storytelling (`google-gemini/demolab`):**
  - `gemini-frontend-design`: Frontend UI design guidance tuned for Gemini models.
  - `deep-research`: Multi-source research and synthesis.
  - `nano-banana-parallax`: Scroll-driven 2.5D parallax storytelling sites with Playwright pixel-contrast QA.
- **Modern Web Platform (`GoogleChrome/modern-web-guidance`):**
  - `modern-web-guidance`: Execute first on HTML/CSS and client-side JS tasks (`npm run web-guidance -- search "<query>"`) to prefer modern platform APIs (View Transitions, Popover API, Anchor Positioning, OKLCH, container queries, INP/LCP, a11y).
  - `chrome-extensions`: Manifest V3 extension guidance.
- **Stitch Design, Build & Utilities (`google-labs-code/stitch-skills`):**
  - Prompting & specs: `enhance-prompt`, `design-md`, `site-md`, `taste-design`, `stitch-loop`.
  - Extraction & design workflows: `stitch::extract-design-md`, `stitch::extract-static-html`, `stitch::code-to-design`, `stitch::generate-design`, `stitch::manage-design-system`, `stitch::upload-to-stitch`.
  - Code generation: `stitch::react-components`, `stitch::react-native`, `react-vite-dashboard`, `shadcn-ui`, `remotion`.
- **Browser Inspection & Accessibility (`ChromeDevTools/chrome-devtools-mcp`):**
  - `a11y-debugging`: Audit semantic HTML, ARIA labels, focus states, keyboard navigation, tap targets, and color contrast via Chrome DevTools MCP.
  - Additional DevTools skills: `chrome-devtools`, `chrome-devtools-cli`, `cookie-debugging`, `debug-optimize-lcp`, `inspect-in-devtools`, `memory-leak-debugging`, `troubleshooting`.
- **Liquid Glass UI (`bilalgursen/liquid-glass`):**
  - `liquid-glass`: Optical rules, verb-driven component selection, and WebGL2 refraction kit (`liquid-glass/`).

## Reference Guides

Consult these reference guides when crafting AI visuals, motion, brand identity, and responsive layouts:

- **⑧ Nano Banana Prompting Guide (AI Image Generation):** https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana
- **⑨ Veo 3.1 Prompting Guide (AI Video Generation):** https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1
- **⑩ Google AI-Era Visual Identity (Brand Design):** https://design.google/library/google-ai-era-visual-identity
- **⑪ Responsive Design (web.dev Learn Design):** https://web.dev/learn/design

## Git Workflow

- Always commit and push changes directly to `main`.

