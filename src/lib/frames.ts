import { app, build, renderOpts, type Built } from "./state.svelte";
import { renderArt, cellSize } from "../../packages/codeart-core/render";
import { animateChars, frameCount, pulseAt } from "../../packages/codeart-core/animate";
import { colorizer } from "../../packages/codeart-core/color";
import { toSvg } from "../../packages/codeart-core/svg";
import { ART_FONT } from "../../packages/codeart-core/looks";
import { toText } from "../../packages/codeart-core/grid";

/** Font size that makes the art `width` pixels wide. */
export function fontForWidth(b: Built, width: number) {
	return Math.max(2, width / (b.grid.cols * 0.6 * b.cellScale));
}

export function drawFrame(canvas: HTMLCanvasElement, b: Built, frame: number, clear: boolean, fontPx?: number) {
	const n = frameCount(app.anim);
	const t = app.anim.scroll ? frame / n : 0;
	const chars = animateChars(b.chars, b.ramp, app.anim, frame);
	const o = { ...renderOpts(b, clear), glowScale: pulseAt(app.anim, frame) };
	if (fontPx) o.fontPx = fontPx;
	renderArt(canvas, b.grid, chars, { ...app.color, t }, o);
}

export function svgFor(b: Built, clear: boolean, width: number) {
	const fontPx = fontForWidth(b, width);
	const { w, h } = cellSize(fontPx);
	const paint = colorizer({ ...app.color, t: 0 });
	const colors: string[][] = [];
	for (let r = 0; r < b.grid.rows; r++) {
		const row: string[] = [];
		for (let c = 0; c < b.grid.cols; c++) row.push(paint(b.grid.cells[r * b.grid.cols + c], r, c, b.grid.rows, b.grid.cols));
		colors.push(row);
	}
	return toSvg(b.chars, (r, c) => colors[r][c], { cellW: w * b.cellScale, cellH: h, fontPx, font: ART_FONT, background: clear ? null : app.render.background, bold: app.render.bold, glow: app.render.glow });
}

export const textFor = (b: Built) => toText(b.chars);
export { build };
