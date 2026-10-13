/** Help text for every tab. The Help panel and the PDF guide both read this, so they never drift. */
export interface HelpSection { id: string; title: string; body: string[] }
export const HELP: HelpSection[] = [
	{ id: "start", title: "Getting started", body: [
		"redactedGlyph turns pictures, logos and words into code art: ASCII, rainbow code, braille, runes and more.",
		"Start it by double-clicking Start redactedGlyph on your Desktop. It opens in your browser at http://127.0.0.1:8790.",
		"Work left to right through the tabs: Make, Characters, Palettes, Animate, Export. The version number is in the top right, so you can tell if you have the newest build.",
	] },
];
export const helpFor = (id: string) => HELP.find((h) => h.id === id) ?? HELP[0];
HELP.push({ id: "make", title: "Make", body: [
	"Choose a picture, logo or SVG, or drop one on the preview. You can also type words and press Use words.",
	"Characters picks which symbols draw the art. Look picks the style: classic blue code, rainbow, RGB split, matrix, amber, ghost, braille, vapor, plain, or your palette.",
	"Columns sets how detailed it is. Contrast and Brightness change which parts fill in. Invert swaps light and dark. Glow adds the neon halo.",
	"See-through background makes a clear PNG for stickers and overlays. Save .txt and Copy text give you the art as plain characters to paste anywhere.",
] });
