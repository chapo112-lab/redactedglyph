# redactedGlyph

Code-art sister app in the redacted suite: pictures, logos, SVGs and words to ASCII,
rainbow code, braille, runes and more, with a character-safety check, a big palette
library, animation, and exports (PNG, transparent PNG, GIF, MP4/WebM, SVG, text) plus
Send to redactedMosh.

## Install (once)
- **Mac / Zorin:** double-click **Update redacted Suite**. It clones this repo next to
  redactedMosh the first time. Then run `bash ~/redactedglyph/launchers/install-launchers.sh`
  once to add the **Start redactedGlyph** icon. (Or clone by hand: `gh repo clone chapo112-lab/redactedglyph`.)
- Needs [Bun](https://bun.sh). Chrome recommended. On Zorin, `sudo apt install fonts-noto fonts-noto-extra fonts-symbola` for more symbols.

## Start
- Double-click **Start redactedGlyph** (installed by `bash launchers/install-launchers.sh`,
  here or in redactedMosh). Opens http://127.0.0.1:8797. If another program already uses
  8797, the launcher leaves it alone and starts Glyph on the next free port (8798…). It
  only opens the browser once `/__redacted/id` answers `{"app":"redactedglyph"}`.
- By hand: `bun install && bun run dev`.

Works on macOS and Linux (Zorin/Ubuntu). Help: the **? Help** button, and `public/guide.pdf`.

## Develop
`bun test` · `bun run build` · `bun run guide` (rebuilds the PDF) · `bun run shots`.
`packages/codeart-core` holds the shared, framework-free code-art engine.
