/** Help text for every tab. The Help panel and the PDF guide both read this, so they never drift. */
export interface HelpSection { id: string; title: string; body: string[] }
export const HELP: HelpSection[] = [
	{ id: "start", title: "Getting started", body: [
		"redactedGlyph turns pictures, logos and words into code art: ASCII, rainbow code, braille, runes and more.",
		"Start it by double-clicking Start redactedGlyph on your Desktop. It opens in your browser at http://127.0.0.1:8797. If another program on your computer already uses that port, the launcher leaves it alone, starts redactedGlyph on the next free port (8798, 8799 …) and opens that instead. It checks that the page really is redactedGlyph before opening it.",
		"Work left to right through the tabs: Make, Characters, Palettes, Animate, Card Maker, Export. The version number is in the top right, so you can tell if you have the newest build.",
	] },
];
HELP.push({ id: "make", title: "Make", body: [
	"Choose a picture, logo or SVG, or drop one on the preview. You can also type words and press Use words.",
	"Characters picks which symbols draw the art. Look picks the style: classic blue code, rainbow, RGB split, matrix, amber, ghost, braille, vapor, plain, or your palette.",
	"Columns sets how detailed it is. Contrast and Brightness change which parts fill in. Invert swaps light and dark. Glow adds the neon halo.",
	"See-through background makes a clear PNG for stickers and overlays. Save .txt and Copy text give you the art as plain characters to paste anywhere.",
] });
HELP.push({ id: "characters", title: "Characters & the safety check", body: [
	"Some symbols don't draw well. A computer may have no font for them (you'd see an empty box), they may be twice as wide as the others (emoji), or they may all be about as dark as each other (flat shading).",
	"The Characters tab tests every character with the fonts on THIS computer and gives each one, and the whole set, a score: good, ok or poor. Your Mac and your Zorin PC can score the same set differently.",
	"Auto-fix swaps broken characters for close look-alikes (ꙮ becomes ◉, 🔥 becomes ▲) and widens the grid when you keep wide characters, so the picture never stretches. Tick Keep exactly what I typed to turn fixes off; you'll still get a warning.",
	"Characters are always sorted light to dark by how much ink they use, so any mix you type still shades properly. Save a good mix as a safe set to reuse it.",
	"Sets marked (rare), like Alchemy and Retro computer, often need extra fonts. On Zorin, sudo apt install fonts-noto fonts-noto-extra fonts-symbola adds most of them.",
] });
HELP.push({ id: "palettes", title: "Palettes & gradients", body: [
	"Over 400 palettes: rainbow and neon, film and retro, nature, one-color ramps, two-color gradients, and palettes inspired by brand colors and pro and college team colors.",
	"The brand and team palettes are colors only, named by their colors (for example Navy & gold). There are no team or company names or logos in the app. If you import someone else's logo yourself, make sure you're allowed to use it.",
	"Search by color or mood words: navy gold, neon, sunset, pastel. Click a card to use it.",
	"Apply as: Per character cycles through the colors, Gradient across sweeps them over the picture (set the angle), By brightness puts the first color in the dark parts and the last in the bright parts.",
	"Make your own: add up to 8 colors, Try it, then Save & use. Pick from my picture pulls the five main colors out of the picture you loaded.",
] });
HELP.push({ id: "logo", title: "Logos", body: [
	"Choose a PNG, JPG or SVG logo on Make. SVGs, and files with logo in the name, switch on This is a logo automatically.",
	"Remove the background clears the plain color around the logo, so it sits on any video. Raise How much counts as background if bits of the old background remain; lower it if parts of the logo disappear. Logos that are already see-through are left alone.",
	"Fill the shape shades the logo with characters. Trace the outline draws just its edges with line characters (─ │ ╱ ╲), which keeps it crisp. Both does the two together.",
	"Fill with a word repeats your word's letters through the shape, for example REDACTED.",
	"Show before / after puts the original next to the code art. Only use logos you're allowed to use.",
] });
HELP.push({ id: "animate", title: "Animate", body: [
	"Colors travel scrolls the rainbow or palette through the art. Character shimmer makes some characters flicker to a lighter or darker neighbor. Glitch flicker slips rows sideways now and then.",
	"Pulse the glow to the beat: type the song's BPM. The loop always holds a whole number of beats, so it repeats without a jump.",
	"Length and frames per second set the loop. Shorter loops and fewer frames make smaller GIFs.",
] });
HELP.push({ id: "cards", title: "Card Maker", body: [
	"Card Maker builds glitch-art prompt cards for Unsaid (unsaid.fyi/el_chapo_GB, @el_chapo_GB). Type a short confession, and if you want a subtitle and a handle. Add a background image or pick a scene, and an optional logo. Background brightness and photo opacity are sliders: raise brightness when a photo looks too dim, and lower opacity to let the scene show through.",
	"Sixteen looks, plus None. None leaves the background, the text and any overlays, with no look on top. Color Peel is the angled RGB peel with wavy edges. HOLOGRAPHIC GHOST is the key look: soft offset echoes of the text and the figure, with an iridescent color that drifts. It stays readable. Choose Inside the ghost to run another look inside those echoes. Look intensity fades the selected look. The newer looks are Grey Static Ghost, Mono Noir Glitch, Soft Holo Foil, Neon Tube Edge, Thermal and Chrome Tear. Datamosh Smear is still there.",
	"Overlays stack, and each one has its own intensity. Static and Paper sit alongside the thinner ones: fine scanlines, film grain, dust and scratches, light leak, halftone dots, a VHS tracking line, a thin grid, chromatic edge fringe and a soft vignette.",
	"Save a portrait PNG (1080×1350), a square PNG (1080×1080), and a looping GIF or MP4 of 2, 3 or 4 seconds. GIF size is Full (1080 wide), Small (about 480 wide, kept under 2 MB for sharing), or both at once. The type is drawn back on top so the words stay readable. Card Maker remembers these settings in this browser.",
	"Batch: a JSON or CSV with id, text, preset and notes, plus optional subtitle, handle, scene, inner, background, logo, seconds, lookAmount, bgBrightness, bgOpacity, overlays and size (full, small or both). Render batch writes a folder per id on this computer (default ~/Unsaid/cards). From a terminal, in the redactedGlyph folder: bun run glyph-card -- --in requests.json --out dir --size both",
	"A sample list lives at scripts/fixtures/unsaid-cards.json.",
] });
HELP.push({ id: "export", title: "Export & send to redactedMosh", body: [
	"Pick a width (512, 1080, 2160 or your own). The art is redrawn at that size, so it stays sharp.",
	"PNG and see-through PNG are stills. GIF is the animated loop (up to 1080 wide to keep files reasonable). MP4 or WebM records the loop in real time. Chrome and Safari make MP4; other browsers make WebM. SVG is real text that stays sharp at any size. Text gives the plain characters.",
	"Send → redactedMosh saves a see-through sticker into the Moshes/stickers folder in your home folder (with a list in index.json) and copies it to your clipboard. In redactedMosh, add it as a logo or image from that folder.",
	"Files you export go to your browser's Downloads folder.",
] });
HELP.push({ id: "install", title: "Install, update & troubleshooting", body: [
	"Mac: double-click Update redacted Suite on your Desktop. It downloads redactedGlyph next to redactedMosh the first time. Then, once, open Terminal and run: bash ~/redactedglyph/launchers/install-launchers.sh to add the Start redactedGlyph icon. After that, just double-click Start redactedGlyph. To update the copy in Claude Projects and keep port 8800, run: cd \"/Users/chapo/Desktop/Claude Projects/redactedglyph\" then git pull --ff-only then xattr -cr launchers src then bun install then REDACTED_GLYPH_PORT=8800 ~/.local/share/redacted/redacted.sh start glyph. The xattr line clears the Mac quarantine flag on the launchers and the source only. Do not run xattr on the whole folder, because that also touches .git.",
	"Zorin PC: same steps, without xattr. Right-click any redacted launcher and pick Update (git pull) and start, then run bash ~/redactedglyph/launchers/install-launchers.sh once. If the Desktop says the launcher is untrusted, right-click it and pick Allow Launching. By hand: cd ~/redactedglyph && git pull --ff-only && bun install then ~/.local/share/redacted/redacted.sh start glyph",
	"It needs Bun (the same as redactedMosh). Chrome works best. Safari works, but use Chrome if something acts up.",
	"Symbols showing as empty boxes? That computer is missing a font. The Characters tab will say so and swap them. On Zorin, sudo apt install fonts-noto fonts-noto-extra fonts-symbola adds most symbols.",
	"Opened a different project instead? Older launchers used port 8790, which other apps also use. Double-click Update redacted Suite: the new launcher uses 8797 and checks it found redactedGlyph before opening the browser. Still wrong? In Terminal, from your redactedMosh folder, run: bash launchers/repair.sh",
	"Didn't start? Look at the log in Moshes/logs/glyph.log in your home folder, or run ~/.local/share/redacted/redacted.sh status.",
] });
export const helpFor = (id: string) => HELP.find((h) => h.id === id) ?? HELP[0];
