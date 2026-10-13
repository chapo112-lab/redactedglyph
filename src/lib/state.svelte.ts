import { defaultGrid, sampleGrid, toChars, type Grid } from "../../packages/codeart-core/grid";
import { defaultColor } from "../../packages/codeart-core/color";
import { defaultRender } from "../../packages/codeart-core/render";
import { charsetById } from "../../packages/codeart-core/charsets";
import { demoSource, type Source } from "./source";
import { defaultFix } from "../../packages/codeart-core/safety";
import { checkChars } from "./measure";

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
	fix: { ...defaultFix(), ...(saved.fix ?? {}) },
	safeSets: (saved.safeSets as { name: string; chars: string }[]) ?? [],
	paletteId: (saved.paletteId as string) ?? "",
	myPalettes: (saved.myPalettes as { id: string; name: string; colors: string[] }[]) ?? [],
});

export function persist() {
	const { charset, customChars, grid, color, render, fix, safeSets, paletteId, myPalettes } = app;
	localStorage.setItem(SAVE, JSON.stringify({ charset, customChars, grid, color: { ...color, t: 0 }, render, fix, safeSets, paletteId, myPalettes }));
}

export const currentChars = () => (app.charset === "custom" ? app.customChars : charsetById(app.charset).chars);
/** Safety-checked characters on this computer: fixed ramp, cell widening, warnings. */
export const report = () => checkChars(currentChars(), app.fix);

export interface Built { grid: Grid; chars: string[][]; ramp: string[]; cellScale: number }
export function build(): Built | null {
	const src = app.source ?? demoSource();
	const rep = report();
	const k = rep.cellScale;
	// Wider cells: fewer columns, and each cell relatively shorter, so the picture keeps its shape.
	const grid = sampleGrid(src.pixels, src.width, src.height, { ...app.grid, cols: app.grid.cols / k, cellAspect: app.grid.cellAspect / k });
	return { grid, chars: toChars(grid, rep.ramp, app.grid.alphaCut), ramp: rep.ramp, cellScale: k };
}
export const renderOpts = (b: Built, clear: boolean) => ({ ...app.render, cellScale: b.cellScale, background: clear ? null : app.render.background });
