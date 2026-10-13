import { defaultGrid, sampleGrid, toChars, type Grid } from "../../packages/codeart-core/grid";
import { defaultColor } from "../../packages/codeart-core/color";
import { defaultRender } from "../../packages/codeart-core/render";
import { charsetById } from "../../packages/codeart-core/charsets";
import { demoSource, type Source } from "./source";

const SAVE = "redactedglyph.settings.v1";
function load() {
	try { return JSON.parse(localStorage.getItem(SAVE) || "{}"); } catch { return {}; }
}
const saved = load();

export const app = $state({
	source: null as Source | null,
	charset: (saved.charset as string) ?? "ascii",
	customChars: (saved.customChars as string) ?? " .oO@",
	grid: { ...defaultGrid(), ...(saved.grid ?? {}) },
	color: { ...defaultColor(), ...(saved.color ?? {}), t: 0 },
	render: { ...defaultRender(), ...(saved.render ?? {}) },
	transparent: false,
	text: "REDACTED",
});

export function persist() {
	const { charset, customChars, grid, color, render } = app;
	localStorage.setItem(SAVE, JSON.stringify({ charset, customChars, grid, color: { ...color, t: 0 }, render }));
}

/** The characters actually used, lightest first. Phase 2 swaps in the safety-checked ramp. */
export function rawRamp(): string[] {
	const s = app.charset === "custom" ? app.customChars : charsetById(app.charset).chars;
	const chars = [...new Set([...s])];
	if (chars[0] !== " ") chars.unshift(" ");
	return chars;
}

export interface Built { grid: Grid; chars: string[][]; ramp: string[] }
export function build(ramp = rawRamp()): Built | null {
	const src = app.source ?? demoSource();
	const grid = sampleGrid(src.pixels, src.width, src.height, app.grid);
	return { grid, chars: toChars(grid, ramp, app.grid.alphaCut), ramp };
}
