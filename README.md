# redactedGlyph

Code-art sister app in the redacted suite: pictures, logos, SVGs and words to ASCII,
rainbow code, braille, runes and more, with a character-safety check, a big palette
library, animation, and exports (PNG, transparent PNG, GIF, MP4/WebM, SVG, text) plus
Send to redactedMosh.

## Start
- Double-click **Start redactedGlyph** (installed by `bash launchers/install-launchers.sh`,
  here or in redactedMosh). Opens http://127.0.0.1:8790.
- By hand: `bun install && bun run dev`.

Works on macOS and Linux (Zorin/Ubuntu). Help: the **? Help** button, and `public/guide.pdf`.

## Develop
`bun test` · `bun run build` · `bun run guide` (rebuilds the PDF) · `bun run shots`.
`packages/codeart-core` holds the shared, framework-free code-art engine.
