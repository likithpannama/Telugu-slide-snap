# Telugu Slide Snap

A fast, client-side multi-slide presentation studio for turning Telugu (and bilingual Telugu + English) text into crisp, high-resolution slides.

## Tech Stack
- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide Icons** (`lucide-react`)
- **Export**: `html-to-image` (`pixelRatio: 2`), `jszip`, `file-saver`
- **Fonts**: 16 locally bundled `@fontsource` Telugu fonts (with Google Fonts fallback)

## Key Features
- **Multi-Slide Deck & Filmstrip**: Add, duplicate, reorder, and delete slides with automatic slide numbering (`01`, `02`, `03`...) and a **Present Fullscreen** mode.
- **Auto-Fit Text & Telugu Safety**: Enforces `line-height >= 1.55` and dynamically scales text to fit cleanly inside the slide above the footer without clipping *vattulu* or *gunintalu*.
- **Direct Double-Click Inline Editing**: Double-click slide text to edit inline with a floating mini-toolbar (font size, color swatches/hex, bold, italic, alignment).
- **16 Telugu Fonts & Live Variations Gallery**: Preview your active slide simultaneously across all 16 Telugu fonts (`Noto Sans Telugu`, `Anek Telugu`, `Noto Serif Telugu`, `Ramabhadra`, `Baloo Tammudu 2`, `Hind Guntur`, `Chathura`, `Dhurjati`, `NTR`, `Mallanna`, `Peddana`, `Mandali`, `Tiro Telugu`, `Ponnala`, `Suranna`, `Gurajada`).
- **7 Curated High-Contrast Themes & 5 Layout Modes**: `Title + Body`, `Big Quote`, `Lyrics / Verse`, `Split Accent`, and `Minimal Card` across `16:9`, `4:3`, `1:1`, and `9:16` aspect ratios.
- **One-Click HD Exports**: Download PNG, JPEG, Copy to Clipboard, Batch-export all 16 font variations, or export the entire deck as a **ZIP**.

## Local Setup

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```
