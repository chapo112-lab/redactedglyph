/** Draw character art onto a canvas (browser only). */
import { ART_FONT, lookById } from "./looks";
import type { Grid } from "./grid";
import { colorizer, type ColorOptions } from "./color";

export interface RenderOptions {
	/** Font size in px; one cell is about 0.6 x 1.2 of this. */
	fontPx: number;
	/** null = transparent background. */
	background: string | null;
	glow: number;
	bold: boolean;
	font?: string;
	/** Widen cells (from the safety check) so wide characters fit. */
	cellScale?: number;
	/** Multiplies the glow (beat pulse). */
	glowScale?: number;
}
export const defaultRender = (): RenderOptions => ({ fontPx: 12, background: "#05060a", glow: 6, bold: true });

export function cellSize(fontPx: number) {
	return { w: fontPx * 0.6, h: fontPx * 1.2 };
}

export function renderArt(
	canvas: HTMLCanvasElement | OffscreenCanvas,
	grid: Grid,
	chars: string[][],
	color: ColorOptions,
	o: RenderOptions,
): void {
	const { w: cw0, h: ch } = cellSize(o.fontPx);
	const cw = cw0 * (o.cellScale ?? 1);
	canvas.width = Math.max(1, Math.ceil(grid.cols * cw));
	canvas.height = Math.max(1, Math.ceil(grid.rows * ch));
	const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
	ctx.clearRect(0, 0, canvas.width, canvas.height);
	if (o.background) {
		ctx.fillStyle = o.background;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
	}
	const look = lookById(color.look);
	ctx.font = `${o.bold ? "bold " : ""}${o.fontPx}px ${o.font ?? ART_FONT}`;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	const paint = colorizer(color);
	const draw = (dx: number, tint: string | null, alpha = 1) => {
		ctx.globalAlpha = alpha;
		for (let r = 0; r < grid.rows; r++) {
			for (let c = 0; c < grid.cols; c++) {
				const s = chars[r]?.[c];
				const cell = grid.cells[r * grid.cols + c];
				const fill = paint(cell, r, c, grid.rows, grid.cols);
				if (!s || s === " " || s === "\u2800") continue;
				ctx.fillStyle = tint ?? fill;
				ctx.fillText(s, (c + 0.5) * cw + dx, (r + 0.5) * ch);
			}
		}
		ctx.globalAlpha = 1;
	};
	if (o.glow > 0 || (o.glowScale ?? 1) > 1) {
		ctx.shadowColor = look.id === "rainbow" || color.mode !== "look" ? "rgba(255,255,255,.55)" : look.glow;
		ctx.shadowBlur = Math.max(o.glow, 4) * (o.glowScale ?? 1) * (o.glow > 0 ? 1 : 0.5);
	}
	if (look.id === "rgb-split") {
		ctx.globalCompositeOperation = "lighter";
		const shift = Math.max(1, Math.round(cw * 0.35));
		draw(-shift, "#ff2a2a", 0.9);
		draw(shift, "#2a6bff", 0.9);
		draw(0, "#2aff6b", 0.9);
		ctx.globalCompositeOperation = "source-over";
	} else draw(0, null);
	ctx.shadowBlur = 0;
}
