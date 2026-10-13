/** Palette and gradient library. Brand- and team-inspired palettes are colors only,
 * named by their colors. No team, league, school or company names, logos or marks. */
import { hexToRgb } from "./color";

export interface Palette { id: string; name: string; group: string; colors: string[]; tags: string[] }

const NAMED: [string, string][] = [
	["black", "#000000"], ["charcoal", "#333a40"], ["slate", "#5b6770"], ["silver", "#a5acaf"], ["white", "#ffffff"], ["cream", "#f3ead3"],
	["navy", "#0b2265"], ["midnight", "#041e42"], ["royal blue", "#0050b5"], ["blue", "#1d6ff2"], ["sky", "#69b3e7"], ["powder blue", "#a7c6ed"], ["teal", "#008e97"], ["aqua", "#00d1d1"], ["turquoise", "#40e0d0"],
	["red", "#d50a0a"], ["crimson", "#a6192e"], ["scarlet", "#e31837"], ["maroon", "#6f263d"], ["burgundy", "#7a1f3d"], ["cardinal", "#97233f"],
	["orange", "#fb4f14"], ["burnt orange", "#bf5700"], ["tangerine", "#ff8200"], ["gold", "#ffb612"], ["old gold", "#b3995d"], ["yellow", "#ffe11f"], ["lemon", "#fff44f"],
	["green", "#00843d"], ["forest", "#154734"], ["kelly green", "#4cbb17"], ["lime", "#a6ff00"], ["mint", "#98ffcc"], ["olive", "#6b7c3f"],
	["purple", "#4f2683"], ["violet", "#8a2be2"], ["lavender", "#b57edc"], ["plum", "#5a2d81"], ["magenta", "#ff00a8"], ["hot pink", "#ff4fa3"], ["pink", "#ffb6c1"],
	["brown", "#4e3629"], ["tan", "#d2b48c"], ["copper", "#b87333"], ["amber", "#ffb000"], ["neon green", "#39ff14"], ["neon pink", "#ff2fd1"], ["cyan", "#00e5ff"], ["electric blue", "#3d7bff"],
];
function nearestName(hex: string): string {
	const [r, g, b] = hexToRgb(hex);
	let best = NAMED[0], d = Infinity;
	for (const n of NAMED) {
		const [r2, g2, b2] = hexToRgb(n[1]);
		const e = (r - r2) ** 2 * 0.3 + (g - g2) ** 2 * 0.59 + (b - b2) ** 2 * 0.11;
		if (e < d) { d = e; best = n; }
	}
	return best[0];
}
export function nameFor(colors: string[]): string {
	const names = [...new Set(colors.map(nearestName))].slice(0, 3);
	const s = names.join(" & ");
	return s.charAt(0).toUpperCase() + s.slice(1);
}

// Pro sports: colors in the spirit of the big leagues, named only by color.
const PRO = `0b2265 a71930 a5acaf|101820 ffb612|203731 ffb612|002244 69be28 a5acaf|0085ca 101820 bfc0bf|97233f 000000 ffb612|241773 000000 9e7c0c|00338d c60c30|008e97 fc4c02|125740 000000 a5acaf|0b162a c83803|4f2683 ffc62f|002c5f a2aaad|e31837 ffb81c|aa0000 b3995d|003594 041e42 869397|0076b6 b0b7bc|fb4f14 000000|311d00 ff3c00|006778 101820 d7a22a|03202f fb4f14|002244 b0b7bc|a5acaf 000000|0080c6 ffc20e|d50a0a ff7900 0a0a08|e31837 000000|0c2340 ffb612|004953 a5acaf 000000|
e03a3e c1d32f 26282a|007a33 ba9653|000000 ffffff|1d1160 00788c a1a1a4|ce1141 000000|860038 041e42 fdbb30|00538c 002b5e b8c4ca|0e2240 fec524|c8102e 1d428a bec0c2|ffc72c 1d428a|552583 fdb927|5d76a9 12173f f5b112|98002e f9a01b|00471b eee1c6|0c2340 236192 9ea2a2|0e2240 005083|006bb6 f58426|7ac143 002d62|1d1160 e56020|ed174c 006bb6|e56020 1d1160 63727a|e03a3e 000000|5a2d81 63727a|c4ced4 000000|ce1141 000000 a1a1a4|002b5c e31837|002b5c 00471b|
a71930 e3d4ad|ce1141 13274f|df4601 000000|bd3039 0c2340|0e3386 cc3433|27251f fd5a1e|c6011f 000000|0c2340 e31937|333366 ef3e42|005a9c ef3e42|002d72 ff5910|12284b ffc52f|0c2c56 005c5c c4ced4|003831 efb21e|12284b c4ced4 8fbce6|092c5c 8fbce6 f5d130|003278 c4ced4|004687 bd9b60|e81828 002d62|002d72 d50032|0c2340 bd3039|134a8e 1d2d5c e8291c|ba0c2f 13274f|003087 e4002c|c41e3a 0c2340|fd5a1e 27251f|33006f c4ced4|ffc52f 12284b|
ce1126 000000|041e42 c8102e|fcb514 000000|006847 8f8f8c|00205b c8102e|6f263d 236192 a2aaad|002654 ce1126|99d9d9 001628|006d75 000000 ea7200|111111 c8102e|c8102e 000000|ff4c00 041e42|041e42 b9975b|002868 fcb514|ce1126 002654|154734 c2912c|8c2633 ffb81c|002f87 fc4c02|00205b ffffff|b4975a 333f42|6f263d a2aaad|236192 a2aaad|ff4c00 00205b|ce1126 000000 c4ced4|69b3e7 041e42|00843d 041e42 6a1b37|
80000a 000000 f1e9d3|1d428a ffc72c|e31837 002b5c|00a94f 000000|5d9741 ffffff|e0103e 004b87|231f20 ceb888|002f65 c8102e|7a1f3d 9b9b9b|ff8200 041e42|f7b5cd 000000|1f2d59 00d1ff|20519f 9ec1ec|d0b17a 1d1160|a50044 004c97|9b2335 0f1f3d|0c2340 b3a369|00245d e31837|a7c6ed 000000|ef3340 2b2f6b`;

const COLLEGE = `9e1b32 828a8f|0021a5 fa4616|bf5700 333f48|f1b82d 000000|782f40 ceb888|7ba4db 13294b|990000 ffcc00|00274c ffcb05|bb0000 666666|0c2340 c99700|041e42 ffc72c|004b87 ffd100|c5050c ffffff|500000 ffffff|c41230 000000|4e2a84 ffffff|154733 eeb211|a5000d ffffff|c8102e 000000|862633 ffc845|f56600 522d80|cc0033 0033a0|ffcc00 000000|003da5 ffffff|000080 c8102e|e00122 003da5|002147 b9975b|01426a ffffff|ff8200 58595b|154734 ffc82e|0033a0 ffc72c|ce1126 008c95|860037 ff6600|a50021 ffffff|00843d ffd200|461d7c fdd023|1d4f91 ffffff|b31b1b 222222|003087 ff671f`;

const BRANDS = `f40009 ffffff 1e1e1e|00704a d4e9e2 1e3932|0071ce ffc220|ff6600 111111|e50914 000000|1db954 191414|ff0000 282828|1877f2 ffffff|e60023 ffffff|ff9900 232f3e|4285f4 ea4335 fbbc05 34a853|000000 ffffff|ffcc00 da291c|e4002b ffffff|00a1e0 ffffff|76b900 000000|0f9d58 ffffff|6441a5 ffffff|ff4500 ffffff|25d366 075e54|0a66c2 ffffff|ff0050 00f2ea 000000|fffc00 000000|ec1c24 ffffff 000000|003087 009cde|cc0000 ffffff|00a8e1 ffffff|9146ff 0e0e10|ff5a5f 00a699|ffd100 000000|e03a3e ffffff|00704a ffffff|c4122f ffffff|0033a0 ffd700|d71921 fbfbfb|f58025 ffffff|0db14b ffffff|ff3008 ffffff|ffcc00 d40511|3b5998 ffffff`;

const HAND: Palette[] = [
	["Rainbow & neon", "Rainbow", "#ff3355 #ff9900 #ffee33 #33ff66 #33ccff #aa66ff", "rainbow pride bright"],
	["Rainbow & neon", "Neon nights", "#ff2fd1 #3d7bff #39ff14 #fffb00", "neon club"],
	["Rainbow & neon", "Synthwave", "#2b0f54 #ab1f65 #ff4f69 #fff7f8", "retro 80s sunset"],
	["Rainbow & neon", "Vaporwave", "#ff71ce #01cdfe #05ffa1 #b967ff #fffb96", "vapor pastel"],
	["Rainbow & neon", "Cyber lime", "#0a0a0a #39ff14 #00e5ff", "matrix hacker green"],
	["Rainbow & neon", "Laser grid", "#120458 #ff00a0 #00f0ff", "laser 80s"],
	["Rainbow & neon", "Glitch RGB", "#ff2a2a #2aff6b #2a6bff", "glitch rgb split"],
	["Rainbow & neon", "Pastel rainbow", "#ffadad #ffd6a5 #fdffb6 #caffbf #9bf6ff #bdb2ff", "soft pastel"],
	["Rainbow & neon", "Hot coals", "#200000 #ff2a00 #ffb000 #fff3b0", "fire embers"],
	["Rainbow & neon", "Ice plasma", "#000428 #004e92 #00e5ff #ffffff", "cold ice"],
	["Rainbow & neon", "Acid", "#d4ff00 #00ff9d #ff00e6", "rave acid"],
	["Rainbow & neon", "Holo foil", "#ff9a9e #fad0c4 #a1c4fd #c2e9fb #d4fc79", "holographic iridescent"],
	["Rainbow & neon", "Ultraviolet", "#1a0033 #6a00ff #d400ff #ff9cf5", "uv purple"],
	["Rainbow & neon", "Toxic", "#0b0f00 #7aff00 #e1ff00", "radioactive"],
	["Rainbow & neon", "Sunset strip", "#f83600 #f9d423 #fe8c00 #ff0080", "sunset warm"],
	["Rainbow & neon", "Ocean neon", "#00c9ff #92fe9d", "ocean"],
	["Rainbow & neon", "Candy", "#ff6ad5 #c774e8 #ad8cff #8795e8 #94d0ff", "sweet"],
	["Rainbow & neon", "Blacklight", "#08001a #3cff00 #ff00f7 #00fff7", "uv party"],
	["Rainbow & neon", "Code blue", "#2f6bff #5b8cff #9cc0ff #e8f0ff", "suite classic"],
	["Rainbow & neon", "Amber CRT", "#1a0f00 #8a4b00 #ffb000 #ffd78a", "terminal retro"],
	["Film & retro", "Teal & orange", "#0b3c49 #1f7a8c #f4a261 #e76f51", "blockbuster movie"],
	["Film & retro", "Noir", "#000000 #3a3a3a #9a9a9a #ffffff", "black white film"],
	["Film & retro", "Sepia", "#2b1b0e #704214 #c49a6c #f1e3c6", "old photo"],
	["Film & retro", "Technicolor", "#c1121f #fdf0d5 #003049 #669bbc", "classic film"],
	["Film & retro", "Polaroid", "#f2e8cf #a7c957 #6a994e #bc4749", "instant"],
	["Film & retro", "VHS", "#1b1b3a #693668 #a74482 #f84aa7 #ff3562", "tape 80s"],
	["Film & retro", "Super 8", "#3d2c1e #b5651d #e8c07d #f6e7cb", "home movie"],
	["Film & retro", "Bleach bypass", "#1c2321 #5e6572 #a9b4c2 #eef1ef", "desaturated war"],
	["Film & retro", "Night vision", "#001100 #00aa00 #66ff66 #ccffcc", "green"],
	["Film & retro", "Game Boy", "#0f380f #306230 #8bac0f #9bbc0f", "8-bit handheld"],
	["Film & retro", "Arcade", "#000000 #ff004d #ffa300 #ffec27 #00e436 #29adff", "pixel 8-bit"],
	["Film & retro", "70s diner", "#d45113 #f9a03f #f8dda4 #813405", "retro warm"],
	["Film & retro", "60s pop", "#ff595e #ffca3a #8ac926 #1982c4 #6a4c93", "pop art"],
	["Film & retro", "Wes pastel", "#f1bb7b #fd6467 #5b1a18 #d67236", "symmetry pastel"],
	["Film & retro", "Blade city", "#05010d #ff4b2b #ff9a00 #00d4ff", "cyberpunk rain"],
	["Film & retro", "Desert planet", "#3b1e08 #b4654a #e1a95f #f5deb3", "sand dune"],
	["Film & retro", "Silver screen", "#111111 #555555 #bbbbbb #f5f5f5", "silent movie"],
	["Film & retro", "Cassette", "#2e2e2e #f2c14e #f78154 #4d9078", "tape"],
	["Film & retro", "Neon noir", "#0b0b1a #e0115f #00bfff", "rain city"],
	["Film & retro", "Faded print", "#ede0d4 #e6ccb2 #ddb892 #b08968 #7f5539", "faded"],
	["Nature", "Ocean deep", "#03045e #0077b6 #00b4d8 #90e0ef", "sea water"],
	["Nature", "Forest", "#081c15 #1b4332 #40916c #95d5b2", "trees green"],
	["Nature", "Autumn", "#6a040f #9d0208 #dc2f02 #f48c06 #ffba08", "fall leaves"],
	["Nature", "Spring bloom", "#ffc8dd #ffafcc #bde0fe #a2d2ff #cdb4db", "flowers"],
	["Nature", "Aurora", "#011627 #2ec4b6 #8ac926 #c77dff", "northern lights"],
	["Nature", "Lava", "#1a0000 #7f0000 #ff3300 #ffcc00", "volcano"],
	["Nature", "Glacier", "#e0fbfc #c2dfe3 #9db4c0 #5c6b73", "ice snow"],
	["Nature", "Desert", "#edc9af #c19a6b #a0522d #5c4033", "sand"],
	["Nature", "Coral reef", "#ff7f50 #ff6f91 #00b4d8 #ffd166", "reef"],
	["Nature", "Moss & stone", "#2f3e46 #354f52 #52796f #84a98c #cad2c5", "earth"],
	["Nature", "Storm", "#0d1b2a #1b263b #415a77 #778da9 #e0e1dd", "rain cloud"],
	["Nature", "Peach sky", "#ffcdb2 #ffb4a2 #e5989b #b5838d #6d6875", "dusk"],
	["Nature", "Jungle", "#132a13 #31572c #4f772d #90a955 #ecf39e", "tropical"],
	["Nature", "Midnight sky", "#000814 #001d3d #003566 #ffc300", "stars night"],
	["Nature", "Lavender field", "#3c096c #7b2cbf #c77dff #e0aaff", "purple flowers"],
	["Nature", "Citrus", "#f9dc5c #f4e285 #a3c4bc #ff7f11", "lemon orange"],
	["Nature", "Cherry blossom", "#fff0f3 #ffccd5 #ff8fa3 #c9184a", "sakura pink"],
	["Nature", "Sandstone", "#f2cc8f #e07a5f #81b29a #3d405b", "canyon"],
	["Nature", "Northern pine", "#0b2b26 #163832 #235347 #8eb69b #daf1de", "pine"],
	["Nature", "Thunder", "#14213d #fca311 #e5e5e5", "lightning"],
].map(([group, name, cols, tags], i) => ({ id: `h${i}`, group, name, colors: cols.split(" "), tags: tags.split(" ") }));

function fromBlock(block: string, group: string, prefix: string, tag: string): Palette[] {
	return block.replace(/\s+/g, "").split("|").filter(Boolean).map((p, i) => {
		const colors = (p.match(/[0-9a-f]{6}/gi) ?? []).map((c) => "#" + c.toLowerCase());
		return { id: `${prefix}${i}`, group, name: nameFor(colors), colors, tags: [tag] };
	});
}
// Spaces are lost by the whitespace strip above, so the blocks list colors back to back.
const pack = (s: string) => s.replace(/ /g, "");

function ramps(): Palette[] {
	const hues = [0, 15, 30, 45, 60, 90, 120, 150, 175, 195, 215, 235, 255, 275, 295, 320, 340];
	const out: Palette[] = [];
	hues.forEach((h, i) => {
		const tone = (s: number, l: number) => hslHex(h, s, l);
		out.push({ id: `m${i}a`, group: "One color", name: `${nearestNameHue(h)} night → light`, colors: [tone(80, 8), tone(80, 30), tone(85, 55), tone(90, 80), "#ffffff"], tags: ["mono"] });
		out.push({ id: `m${i}b`, group: "One color", name: `${nearestNameHue(h)} glow`, colors: [tone(100, 20), tone(100, 50), tone(100, 72)], tags: ["mono", "glow"] });
		out.push({ id: `m${i}c`, group: "One color", name: `Soft ${nearestNameHue(h).toLowerCase()}`, colors: [tone(35, 25), tone(40, 55), tone(45, 85)], tags: ["mono", "pastel"] });
	});
	return out;
}
function twoTone(): Palette[] {
	const base = ["#ff3355", "#ff9900", "#ffee33", "#39ff14", "#00e5ff", "#3d7bff", "#8a2be2", "#ff2fd1", "#ffffff", "#000000", "#b3995d", "#008e97"];
	const out: Palette[] = [];
	for (let i = 0; i < base.length; i++) for (let j = 0; j < base.length; j++) if (i !== j && !(base[i] === "#000000" && base[j] === "#ffffff")) {
		const colors = [base[i], base[j]];
		out.push({ id: `g${i}-${j}`, group: "Two-color gradients", name: nameFor(colors).replace(" & ", " → "), colors, tags: ["gradient"] });
	}
	return out;
}
function hslHex(h: number, s: number, l: number): string {
	s /= 100; l /= 100;
	const k = (n: number) => (n + h / 30) % 12;
	const a = s * Math.min(l, 1 - l);
	const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
	return "#" + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
}
function nearestNameHue(h: number): string {
	const n = nearestName(hslHex(h, 90, 50));
	return n.charAt(0).toUpperCase() + n.slice(1);
}

export const PALETTES: Palette[] = [
	...HAND,
	...fromBlock(pack(BRANDS), "Brand-inspired", "b", "brand"),
	...fromBlock(pack(PRO), "Team-inspired (pro)", "t", "team"),
	...fromBlock(pack(COLLEGE), "Team-inspired (college)", "c", "college team"),
	...ramps(),
	...twoTone(),
];
// Same colors can appear twice in the team lists; give duplicate names a number.
{
	const seen = new Map<string, number>();
	for (const p of PALETTES) {
		const n = (seen.get(p.name) ?? 0) + 1;
		seen.set(p.name, n);
		if (n > 1) p.name = `${p.name} ${n}`;
	}
}
export const PALETTE_GROUPS = [...new Set(PALETTES.map((p) => p.group))];

export function searchPalettes(q: string, list: Palette[] = PALETTES): Palette[] {
	const words = q.toLowerCase().split(/[\s,]+/).filter(Boolean);
	if (!words.length) return list;
	return list.filter((p) => {
		const hay = `${p.name} ${p.group} ${p.tags.join(" ")} ${p.colors.map(nearestName).join(" ")}`.toLowerCase();
		return words.every((w) => hay.includes(w));
	});
}

/** Pull the main colors out of a picture (simple k-means on a sample of pixels). */
export function paletteFromPixels(px: Uint8ClampedArray, k = 5): string[] {
	const pts: number[][] = [];
	const step = Math.max(1, Math.floor(px.length / 4 / 4000));
	for (let i = 0; i < px.length; i += 4 * step) if (px[i + 3] > 128) pts.push([px[i], px[i + 1], px[i + 2]]);
	if (!pts.length) return [];
	let cents = Array.from({ length: k }, (_, i) => pts[Math.floor(((i + 0.5) * pts.length) / k)].slice());
	for (let it = 0; it < 12; it++) {
		const sums = cents.map(() => [0, 0, 0, 0]);
		for (const p of pts) {
			let bi = 0, bd = Infinity;
			cents.forEach((c, i) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; bi = i; } });
			const s = sums[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
		}
		cents = cents.map((c, i) => (sums[i][3] ? [sums[i][0] / sums[i][3], sums[i][1] / sums[i][3], sums[i][2] / sums[i][3]] : c));
	}
	const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
	return cents.sort((a, b) => lum(a) - lum(b)).map((c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""));
}
