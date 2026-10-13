/** The suite's code-art looks. Same ids, characters and colors as redactedMosh's
 * sticker pack (openmosh src/lib/stickers/text-sticker.ts) so art made here
 * matches stickers made there. Keep the two in sync. */
export const LOOKS = [
	{ id: "classic-blue", label: "Classic blue code", chars: "01{}<>/=;:+*#$", colors: ["#2f6bff", "#5b8cff", "#9cc0ff", "#e8f0ff"], glow: "#3d7bff" },
	{ id: "rgb-split", label: "RGB split", chars: "01{}<>/=;:+*#$", colors: ["#ffffff", "#dfe8ff"], glow: "#ff3df0" },
	{ id: "rainbow", label: "Rainbow code", chars: "01{}<>/=;:+*#$&%", colors: [] as string[], glow: "#ffffff" },
	{ id: "matrix", label: "Matrix green", chars: "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿ01", colors: ["#0b7a2a", "#18c43f", "#7dff9b"], glow: "#1aff5a" },
	{ id: "amber", label: "Amber terminal", chars: "01#$%&*+=<>", colors: ["#8a4b00", "#ffb000", "#ffd78a"], glow: "#ffb000" },
	{ id: "ghost", label: "Mono ghost", chars: ".:;-=+", colors: ["#9aa0a6", "#e8eaed"], glow: "#ffffff" },
	{ id: "braille", label: "Braille static", chars: "⠁⠃⠇⠏⠟⠿⡿⣿⣷⣯⣟⡾⢿", colors: ["#c8d0ff", "#ffffff"], glow: "#8fa2ff" },
	{ id: "vapor", label: "Vapor", chars: "01<>/*+~", colors: ["#ff71ce", "#01cdfe", "#b967ff", "#fffb96"], glow: "#ff71ce" },
	{ id: "plain", label: "Plain color", chars: "", colors: ["#ffffff"], glow: "#ffffff" },
	{ id: "palette", label: "Use my palette", chars: "", colors: [] as string[], glow: "#ffffff" },
] as const;
export type LookId = (typeof LOOKS)[number]["id"];
export const lookById = (id: string) => LOOKS.find((l) => l.id === id) ?? LOOKS[0];

/** Tiny deterministic random so the same art always renders the same. */
export function seeded(seed: number): () => number {
	let s = seed >>> 0 || 1;
	return () => {
		s ^= s << 13;
		s ^= s >>> 17;
		s ^= s << 5;
		return (s >>> 0) / 4294967296;
	};
}

export function hashText(text: string): number {
	let h = 2166136261;
	for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
	return h >>> 0;
}

/** Fonts that cover the most symbols on a Mac and on Zorin/Ubuntu. */
export const ART_FONT =
	'ui-monospace,Menlo,"DejaVu Sans Mono","Noto Sans Mono","Apple Symbols","Noto Sans Symbols 2","Noto Sans Symbols","Noto Sans Runic","Segoe UI Symbol","Noto Color Emoji","Apple Color Emoji","Hiragino Sans","Noto Sans CJK JP",monospace';
