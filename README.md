# PDF Editor

A simple, beautiful, fully-functional PDF editor — built with **Next.js 14** (App Router).

Open any PDF, add text, images, signatures, shapes, and freehand drawings, then download an edited PDF. Everything happens in your browser — no uploads, no accounts, no servers storing your files.

## Features

- Open any PDF (drag & drop or file picker)
- Add **text** with full font, size, color, weight, and italic control
- Add **images** (PNG / JPG / etc) — fits to page automatically
- Add **signatures** — draw with mouse / touch, or upload a transparent PNG
- Draw **rectangles** and **ellipses** with stroke & fill controls
- **Freehand draw** with adjustable stroke width and color
- Drag, resize and inline-edit every object
- Multi-page support with a sidebar page list
- Zoom 40 % – 300 %
- Undo / redo (⌘Z / ⌘⇧Z)
- Delete with `Delete` / `Backspace`
- Keyboard shortcuts: `V` select, `T` text, `R` rect, `O` ellipse, `D` draw
- Export edited PDF (rasterizes nothing — text stays as real text via `pdf-lib`)

## Tech

- **Next.js 14** (App Router) — single project, frontend + backend
- **React 18**
- [`pdfjs-dist`](https://www.npmjs.com/package/pdfjs-dist) for rendering pages
- [`pdf-lib`](https://www.npmjs.com/package/pdf-lib) for writing the edited PDF
- Vanilla CSS — no UI framework, no Tailwind, no build complexity

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

To build for production:

```bash
npm run build
npm start
```

API health check: `GET /api/health`.

## Project layout

```
app/
  layout.js          # root layout
  page.js            # entry — dynamic-imports the client editor
  globals.css        # all styles
  api/health/route.js
components/
  Editor.js          # main editor — state, toolbar, layout
  PdfPage.js         # renders one PDF page + interaction overlay
  Annotation.js      # draggable / resizable annotation
  Properties.js      # right-hand properties panel
  SignatureModal.js  # draw or upload a signature
  Icons.js           # inline SVG icons
lib/
  pdfUtils.js        # pdfjs + pdf-lib helpers
```

## How it works

1. `pdfjs-dist` parses the PDF and renders each page to a `<canvas>`.
2. A transparent overlay above each canvas captures clicks/drags to create / move / resize annotations.
3. Annotations are stored in React state keyed by page number, in PDF base coordinates (top-left origin, pixels at scale 1).
4. On **Download**, `pdf-lib` opens the **original** PDF bytes (so the source content is preserved perfectly) and stamps each annotation onto the correct page in its real PDF coordinates.

No files are ever uploaded — the entire pipeline runs in the browser.
