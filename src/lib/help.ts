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
