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

## Card Maker
Glitch-art prompt cards for Unsaid (`unsaid.fyi/el_chapo_GB`, `@el_chapo_GB`). Open the **Card Maker** tab: confession, optional subtitle and handle, a scene or a background image, an optional logo. Background **brightness** (0–2) and **photo opacity** lift a dim photo or let the scene show through.

One click picks a look. **None** applies no look (background, text and overlays only). **Color Peel** is the angled RGB peel. **HOLOGRAPHIC GHOST** is the key look (soft ghost echoes, drifting iridescent color); another look can be layered inside it. **Look intensity** fades the selected look. Alongside the first ten: Grey Static Ghost, Mono Noir Glitch, Soft Holo Foil, Neon Tube Edge, Thermal and Chrome Tear.

Overlays stack, each with its own intensity: Static, Paper, fine scanlines, film grain, dust and scratches, light leak, halftone dots, a VHS tracking line, a thin grid, chromatic edge fringe and a soft vignette.

Exports are a 1080×1350 PNG, a 1080×1080 PNG, a 2–4 second MP4, and a GIF at **full** (1080×1350), **small** (480×600, kept under 2 MB) or **both**.

Batch, from the tab or from a terminal (each request gets a folder named by its id):

```bash
bun run glyph-card -- --in scripts/fixtures/unsaid-cards.json --out "$HOME/Unsaid/cards" --size both
```

A request is `id`, `text`, `preset`, `notes`, plus optional `subtitle`, `handle`, `scene`, `inner`, `background`, `logo`, `seconds`, `lookAmount` (0–1), `bgBrightness` (0–2), `bgOpacity` (0–1), `overlays` and `size` (`full`, `small` or `both`). Overlays can be `"scanlines:0.4,grain"` or a list of `{ "id", "amount" }`. CSV works the same, with a header row. `--size` on the command applies when a row doesn't set its own.

### Update
The default port stays 8797 and is overridden with `REDACTED_GLYPH_PORT` (8800 on this Mac). The suite also looks in `~/redactedglyph` and under `~/Desktop/Claude Projects/`.

Mac (Claude Projects copy, port 8800). `xattr` is only the launchers and `src`, never the whole repo, so it does not touch `.git`:

```bash
cd "/Users/chapo/Desktop/Claude Projects/redactedglyph"
git pull --ff-only
xattr -cr launchers src
bun install
REDACTED_GLYPH_PORT=8800 ~/.local/share/redacted/redacted.sh start glyph
```

Zorin (no `xattr`):

```bash
cd ~/redactedglyph
git pull --ff-only
bun install
~/.local/share/redacted/redacted.sh start glyph
```

Or double-click **Update redacted Suite** / right-click the launcher and pick **Update (git pull) and start**. That still uses port 8797 unless `REDACTED_GLYPH_PORT` is set.

## Develop
`bun test` · `bun run build` · `bun run guide` (rebuilds the PDF) · `bun run shots`.
`packages/codeart-core` holds the shared, framework-free code-art engine.
