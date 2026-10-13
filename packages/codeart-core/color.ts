import { lookById, seeded } from "./looks";
import type { Cell } from "./grid";

export type ColorMode = "look" | "source" | "cycle" | "gradient" | "brightness";
export interface ColorOptions {
	look: string;
	mode: ColorMode;
	/** Palette colors for cycle / gradient / brightness. */
	palette: string[];
	/** Gradient angle in degrees (0 = left to right). */
	angle: number;
	seed: number;
	/** Animation time 0..1 around the loop (shifts rainbow and palettes). */
	t: number;
}
export const defaultColor = (): ColorOptions => ({ look: "rainbow", mode: "look", palette: [], angle: 0, seed: 7, t: 0 });

export function hexToRgb(hex: string): [number, number, number] {
	let h = hex.replace("#", "");
	if (h.length === 3) h = [...h].map((c) => c + c).join("");
	const n = parseInt(h.slice(0, 6), 16) || 0;
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (r: number, g: number, b: number) =>
	"#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

/** Color at position u (0..1) along a list of stops, wrapping when loop is true. */
export function mix(stops: string[], u: number, loop = false): string {
	if (!stops.length) return "#ffffff";
	if (stops.length === 1) return stops[0];
	const segs = loop ? stops.length : stops.length - 1;
	let x = loop ? ((u % 1) + 1) % 1 : Math.min(1, Math.max(0, u));
	x *= segs;
	const i = Math.min(segs - 1, Math.floor(x));
	const f = x - i;
	const a = hexToRgb(stops[i]), b = hexToRgb(stops[(i + 1) % stops.length]);
	return rgbToHex(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
}

/** A per-art color function: (cell, row, col, rows, cols) -> CSS color. */
export function colorizer(o: ColorOptions) {
	const look = lookById(o.look);
	const rnd = seeded(o.seed);
	return (cell: Cell, r: number, c: number, rows: number, cols: number): string => {
		const pick = rnd();
		if (o.mode === "source") return rgbToHex(cell.r, cell.g, cell.b);
		const pal = o.palette.length ? o.palette : look.colors.length ? [...look.colors] : [];
		if (o.mode === "look" || !pal.length) {
			if (look.id === "rainbow" || !pal.length) return `hsl(${Math.round((r * 14 + c * 4 + o.seed + o.t * 360) % 360)} 95% 62%)`;
			return pal[Math.min(pal.length - 1, Math.floor(pick * pal.length))];
		}
		if (o.mode === "cycle") return pal[(((r + c + Math.floor(o.t * pal.length * 4)) % pal.length) + pal.length) % pal.length];
		if (o.mode === "brightness") return mix(pal, cell.lum);
		const rad = (o.angle * Math.PI) / 180;
		const u = ((c / Math.max(1, cols - 1)) * Math.cos(rad) + (r / Math.max(1, rows - 1)) * Math.sin(rad)) / (Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad)) || 1);
		return mix(pal, u + o.t, o.t > 0);
	};
}
