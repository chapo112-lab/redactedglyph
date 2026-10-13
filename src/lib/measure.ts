/** Measure characters with the fonts on THIS computer (Mac and Zorin differ). */
import { ART_FONT } from "../../packages/codeart-core/looks";
import { analyzeSet, isAmbiguous, type FixOptions, type Measure, type SetReport } from "../../packages/codeart-core/safety";

const PX = 40;
let ctx: CanvasRenderingContext2D | null = null;
let tofuW = 0, cellW = 0;
let tofuPx: Uint8ClampedArray | null = null;
const cache = new Map<string, Measure>();

function setup() {
	if (ctx) return ctx;
	const c = document.createElement("canvas");
	c.width = PX * 4; c.height = PX * 2;
	ctx = c.getContext("2d", { willReadFrequently: true })!;
	ctx.font = `bold ${PX}px ${ART_FONT}`;
	tofuW = ctx.measureText("\u{10FFFD}").width;
	cellW = ctx.measureText("M").width;
	tofuPx = draw(ctx, "\u{10FFFD}");
	return ctx;
}

function draw(g: CanvasRenderingContext2D, ch: string) {
	g.clearRect(0, 0, g.canvas.width, g.canvas.height);
	g.textBaseline = "middle";
	g.textAlign = "center";
	g.fillStyle = "#fff";
	g.fillText(ch, PX * 2, PX);
	return g.getImageData(0, 0, g.canvas.width, g.canvas.height).data;
}

/** Same shape as the "no glyph" box? (A monospace font gives every character the same width, so width alone can't tell.) */
function looksLikeTofu(a: Uint8ClampedArray, w: number): boolean {
	if (!tofuPx) return false;
	if (Math.abs(w - tofuW) > 0.5) return false;
	let diff = 0, ink = 0;
	for (let i = 3; i < a.length; i += 4) {
		if (a[i] > 30 || tofuPx[i] > 30) ink++;
		if (Math.abs(a[i] - tofuPx[i]) > 60) diff++;
	}
	return ink > 0 && diff / ink < 0.08;
}

export function measureChar(ch: string): Measure {
	const hit = cache.get(ch);
	if (hit) return hit;
	const g = setup();
	const w = g.measureText(ch).width;
	const cw = cellW, chh = PX * 1.2;
	const x0 = PX * 2 - cw / 2, y0 = PX - chh / 2;
	const data = draw(g, ch);
	let inside = 0, outside = 0, colored = 0, inked = 0;
	for (let y = 0; y < g.canvas.height; y++) for (let x = 0; x < g.canvas.width; x++) {
		const i = (y * g.canvas.width + x) * 4;
		const a = data[i + 3] / 255;
		if (a < 0.05) continue;
		inked++;
		const r = data[i], gg = data[i + 1], b = data[i + 2];
		if (Math.max(r, gg, b) - Math.min(r, gg, b) > 40) colored++;
		if (x >= x0 && x < x0 + cw && y >= y0 && y < y0 + chh) inside += a; else outside += a;
	}
	const ascii = /^[\x20-\x7e]$/.test(ch);
	const blank = /^\s$|\u2800/u.test(ch);
	const m: Measure = {
		ch,
		missing: !blank && !ascii && (inked === 0 || looksLikeTofu(data, w)),
		width: cw ? w / cw : 1,
		ambiguous: isAmbiguous(ch),
		color: inked > 0 && colored / inked > 0.3,
		ink: blank ? 0 : Math.min(1, inside / (cw * chh)),
		spill: outside > inside * 0.25 && outside > 20,
	};
	cache.set(ch, m);
	return m;
}

export function checkChars(chars: string, fix: FixOptions): SetReport {
	const list = [...new Set([...chars.replace(/[\r\n\t]/g, "")])];
	if (!list.includes(" ")) list.unshift(" ");
	return analyzeSet(list.map(measureChar), fix);
}
