# ui-kit-gemini

A project-scoped **Gemini + Antigravity** UI design kit bundling Google's design skills, the `DESIGN.md` specification (*Atmospheric Glass* starter theme), Modern Web Guidance, and Chrome DevTools MCP — installed strictly inside this repository.

---

## UI Display Pages (Pure HTML, CSS, JavaScript)

Standalone, zero-dependency showcases of the **Atmospheric Glass** design system live in the repository root:

- [`index.html`](index.html) / [`styles.css`](styles.css) / [`app.js`](app.js) — Compact header with 8 live color palettes (`Atmospheric`, `Liquid Studio`, `Mint Breeze`, `Ocean Depths`, `Emerald`, `Solar Amber`, `Glacier`, `Crimson Dusk`), a Flow moving gradient toggle, live weather display, surface blur/alpha + WebGL2 Liquid Glass lab, interactive station list, native `<dialog>` modal, and copyable token grid.
- [`liquid-glass.html`](liquid-glass.html) / [`liquid-glass.css`](liquid-glass.css) / [`liquid-glass.js`](liquid-glass.js) / [`liquid-glass/`](liquid-glass/) — Zero-build vanilla ESM port of [`bilalgursen/liquid-glass`](https://github.com/bilalgursen/liquid-glass) (MIT) featuring real-time WebGL2 edge-bevel refraction, chromatic dispersion, gel spring pull physics, tactile controls (`RangeSlider`, `Switch`, `Checkbox`), `GlassTabs`, `GlassBadge`, `GlassActionButton`, `GlassSlideToConfirm`, GPU page distortion waves (`sweepPage`), live Optics Tuner with draggable lens, HIG dialog, popover, accordion, and toasts.
- [`parallax.html`](parallax.html) / [`parallax.css`](parallax.css) / [`parallax.js`](parallax.js) — Multi-plane CSS scroll-driven parallax showcase (`view-timeline` / `scroll()` with `IntersectionObserver` fallback, 5-layer horizon, 3-speed velocity columns, opposing horizontal drift ribbons, and shared palette & moving-gradient persistence).
- [`soundtrack.html`](soundtrack.html) / [`soundtrack.css`](soundtrack.css) / [`soundtrack.js`](soundtrack.js) / [`soundtrack-audio.js`](soundtrack-audio.js) — Live Web Audio recreation of [`kubai087/demo-soundtrack`](https://github.com/kubai087/demo-soundtrack) (MIT) with 7 procedural moods, 10 synthesised UI interaction sounds, palette-matched 8 × 8 Bayer dither FFT visualiser, Auto Demo & Interactive task modes, `cues.json` export, and 48 kHz stereo `.wav` rendering.
- [`erwin-smith/`](erwin-smith/index.html) — Self-contained Traditional Chinese **4K multi-plane 2.5D parallax storytelling** microsite (*艾爾文·史密斯：獻出心臟*) built with the `nano-banana-parallax` skill (`google-gemini/demolab`), 6 painterly scenes, 4 physical one-way transition wipes (symmetrical fortress gates, forest trunk, iron-oak crossbeam, gothic fluted pillar) + sky tilt, Node.js + `sharp` RGBA WebP pipeline (`3840x2160`), native `<dialog>` oath & chronology modals, and Playwright pixel-contrast QA (14/14 desktop audits passed).

```bash
npm run preview                        # Serve locally at http://localhost:4173
```

---

## 1. Starter Design System (`Atmospheric Glass`)

Seeded from [`google-labs-code/design.md` (`examples/atmospheric-glass`)](https://github.com/google-labs-code/design.md/tree/main/examples/atmospheric-glass) with [`@google/design.md`](https://github.com/google-labs-code/design.md) installed as a local `devDependency`:

- `DESIGN.md` — Structured YAML design tokens + human-readable visual guidelines.
- `design_tokens.json` — Design Tokens Community Group (DTCG) JSON export.
- `tailwind.config.js` — Tailwind CSS v3 theme extension derived from `DESIGN.md`.

### Useful Scripts

```bash
npm run preview                        # Serve the pure HTML/CSS/JS display page on port 4173
npm run design:lint                    # Validate DESIGN.md tokens & WCAG contrast
npm run design:diff DESIGN.md v2.md    # Diff two DESIGN.md revisions
npm run web-guidance -- search "popover" # Query Modern Web Guidance CLI
npm run skills:list                    # List project-installed skills
npm run skills:update                  # Update project skills from skills-lock.json
```

---

## 2. Installed Agent Skills (30 Project-Scoped Skills)

All skills are copied into `.agents/skills/` and tracked in `skills-lock.json` (no global installs):

### `google-gemini/demolab` (3 skills)
- `gemini-frontend-design` — Frontend UI design skill tuned for Gemini models.
- `deep-research` — Multi-agent research and cited report synthesis.
- `nano-banana-parallax` — Scroll-driven 2.5D parallax storytelling sites with Playwright QA.

### `google-labs-code/stitch-skills` (16 skills)
- **Design:** `stitch::code-to-design` (`stitch-code-to-design`), `stitch::extract-design-md` (`stitch-extract-design-md`), `stitch::extract-static-html` (`stitch-extract-static-html`), `stitch::generate-design` (`stitch-generate-design`), `stitch::manage-design-system` (`stitch-manage-design-system`), `stitch::upload-to-stitch` (`stitch-upload-to-stitch`)
- **Build:** `stitch::react-components` (`stitch-react-components`), `stitch::react-native` (`stitch-react-native`), `react-vite-dashboard`, `remotion`, `shadcn-ui`
- **Utilities:** `design-md`, `enhance-prompt`, `site-md`, `stitch-loop`, `taste-design`

### `GoogleChrome/modern-web-guidance` (2 skills)
- `modern-web-guidance` — Token-efficient guidance for 280+ modern HTML/CSS/JS platform features (View Transitions, Anchor Positioning, Popover API, OKLCH, container queries, CWV/INP, accessibility).
- `chrome-extensions` — Chrome Extension Manifest V3 and Web Store guidance.

### `ChromeDevTools/chrome-devtools-mcp` (8 skills)
- `a11y-debugging` — Accessibility auditing (semantic HTML, ARIA, focus, keyboard nav, tap targets, contrast).
- `chrome-devtools`, `chrome-devtools-cli`, `cookie-debugging`, `debug-optimize-lcp`, `inspect-in-devtools`, `memory-leak-debugging`, `troubleshooting`.

### `bilalgursen/liquid-glass` (1 skill)
- `liquid-glass` — Verb-driven component selection and optical guidelines for WebGL2 refractive glass buttons, tabs, badges, cards, sliders, switches, checkboxes, and GPU distortion sweeps (`SKILL.md` + `references/components.md`, `references/layout.md`).

---

## 3. MCP Server Configuration

### Chrome DevTools MCP (Project-Scoped)

Configured via the workspace plugin in `.agents/plugins/chrome-devtools-mcp/`:
- `.agents/plugins/chrome-devtools-mcp/plugin.json`
- `.agents/plugins/chrome-devtools-mcp/mcp_config.json`

By default, it runs `npx -y chrome-devtools-mcp@latest` (which launches Chrome automatically). To attach to Antigravity's built-in browser instead, add `"--browser-url=http://127.0.0.1:9222"` to `"args"` in `.agents/plugins/chrome-devtools-mcp/mcp_config.json`.

### Google Stitch MCP (Optional, User-Level Only)

Several Stitch skills (`stitch::generate-design`, `stitch::manage-design-system`, `stitch::upload-to-stitch`, etc.) connect to the remote Stitch MCP server, which requires a personal API key from [stitch.withgoogle.com](https://stitch.withgoogle.com) (**Settings → API Keys**).

Keep API keys **out of git** by adding the `stitch` server to your user-level `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "stitch": {
      "serverUrl": "https://stitch.googleapis.com/mcp",
      "headers": {
        "X-Goog-Api-Key": "YOUR_STITCH_API_KEY"
      }
    }
  }
}
```

*(Never commit API keys or secrets into this repository.)*

---

## 4. Reference Guides

- **⑧ Nano Banana Prompting Guide (AI Image Generation):** https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana
- **⑨ Veo 3.1 Prompting Guide (AI Video Generation):** https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1
- **⑩ Google AI-Era Visual Identity (Brand Design):** https://design.google/library/google-ai-era-visual-identity
- **⑪ Responsive Design (web.dev Learn Design):** https://web.dev/learn/design
