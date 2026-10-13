/** Character sets, lightest to darkest. A space is always the "empty" end. */
export interface CharSet { id: string; label: string; group: string; chars: string }
export const CHARSETS: CharSet[] = [
	{ id: "ascii", label: "Classic ASCII", group: "Basics", chars: " .:-=+*#%@" },
	{ id: "ascii-long", label: "ASCII deep (70 steps)", group: "Basics", chars: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$" },
	{ id: "blocks", label: "Blocks ░▒▓█", group: "Basics", chars: " ░▒▓█" },
	{ id: "code", label: "Code symbols", group: "Basics", chars: " .:;=+<>{}/01#$" },
	{ id: "binary", label: "Binary 0 1", group: "Basics", chars: " .01" },
	{ id: "dots", label: "Dots", group: "Basics", chars: " ·•●" },
	{ id: "braille", label: "Braille ⣿", group: "Basics", chars: "⠀⠁⠃⠇⠏⠟⠿⡿⣿" },
	{ id: "shapes", label: "Shapes", group: "Basics", chars: " ·▫▪◇◆■" },
	{ id: "stars", label: "Stars", group: "Basics", chars: " ·✧☆✦★" },
	{ id: "box", label: "Box drawing", group: "Basics", chars: " ─│┼╋█" },
	{ id: "katakana", label: "Matrix katakana", group: "Basics", chars: " ｰｨｲｳｴｵｶｷｸｹｺｻｼｽｾｿ" },
	{ id: "custom", label: "My own characters", group: "Mine", chars: " .oO@" },
];
export const charsetById = (id: string) => CHARSETS.find((c) => c.id === id) ?? CHARSETS[0];
