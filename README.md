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
Glitch-art prompt cards for Unsaid (`unsaid.fyi/el_chapo_GB`, `@el_chapo_GB`). Open the **Card Maker** tab: confession, optional subtitle and handle, a scene or a background image, an optional logo. One click picks a look. **Color Peel** is the angled RGB peel. **HOLOGRAPHIC GHOST** is the key look (soft ghost echoes, drifting iridescent color); another look can be layered inside it.

Exports are a 1080×1350 PNG, a 1080×1080 PNG, and a 2–4 second looping GIF and MP4.

Batch, from the tab or from a terminal (each request gets a folder named by its id):

```bash
bun run glyph-card -- --in scripts/fixtures/unsaid-cards.json --out "$HOME/Unsaid/cards"
```

A request is `id`, `text`, `preset`, `notes`, plus optional `subtitle`, `handle`, `scene`, `inner`, `background`, `logo`, `seconds`. CSV works the same, with a header row.

### Update
Mac (this folder, port 8800):

```bash
cd "/Users/chapo/Desktop/Claude Projects/redactedglyph"
git pull --ff-only
bun install
REDACTED_GLYPH_PORT=8800 ~/.local/share/redacted/redacted.sh start glyph
```

Zorin:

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
