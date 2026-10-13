/** Turn pixels into a grid of character cells. Pure, so it is unit tested. */
export interface GridOptions {
	cols: number;
	/** Height / width of one character cell. Monospace fonts are about 2. */
	cellAspect: number;
	contrast: number; // 1 = as is
	brightness: number; // 0 = as is, -1..1
	invert: boolean;
	/** Cells below this alpha (0..1) stay empty, so transparent logos stay clear. */
	alphaCut: number;
	/** Stretch the picture's darkest..brightest to the full range first. */
	autoLevels?: boolean;
}
export interface Cell { lum: number; a: number; r: number; g: number; b: number }
export interface Grid { cols: number; rows: number; cells: Cell[] }

export const defaultGrid = (): GridOptions => ({ cols: 96, cellAspect: 2, contrast: 1.2, brightness: 0, invert: false, alphaCut: 0.25, autoLevels: true });

export function sampleGrid(px: Uint8ClampedArray, w: number, h: number, o: GridOptions): Grid {
	const cols = Math.max(1, Math.min(400, Math.round(o.cols)));
	const cw = w / cols;
	const ch = cw * o.cellAspect;
	const rows = Math.max(1, Math.round(h / ch));
	const cells: Cell[] = [];
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			const x0 = Math.floor(c * cw), x1 = Math.max(x0 + 1, Math.min(w, Math.floor((c + 1) * cw)));
			const y0 = Math.floor((r * h) / rows), y1 = Math.max(y0 + 1, Math.min(h, Math.floor(((r + 1) * h) / rows)));
			let sr = 0, sg = 0, sb = 0, sa = 0, n = 0;
			const step = Math.max(1, Math.floor((x1 - x0) / 4));
			for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) {
				const i = (y * w + x) * 4;
				const a = px[i + 3] / 255;
				sr += px[i] * a; sg += px[i + 1] * a; sb += px[i + 2] * a; sa += a; n++;
			}
			const a = n ? sa / n : 0;
			const r_ = sa ? sr / sa : 0, g_ = sa ? sg / sa : 0, b_ = sa ? sb / sa : 0;
			cells.push({ lum: (0.2126 * r_ + 0.7152 * g_ + 0.0722 * b_) / 255, a, r: r_, g: g_, b: b_ });
		}
	}
	let lo = 0, hi = 1;
	if (o.autoLevels) {
		const l = cells.filter((c) => c.a >= o.alphaCut).map((c) => c.lum).sort((a, b) => a - b);
		if (l.length >= 2) {
			lo = l[Math.floor(l.length * 0.02)];
			hi = l[Math.floor(l.length * 0.98)];
			if (hi - lo < 0.05) { lo = 0; hi = 1; }
		}
	}
	for (const c of cells) {
		let lum = (c.lum - lo) / (hi - lo);
		lum = (lum - 0.5) * o.contrast + 0.5 + o.brightness;
		lum = Math.min(1, Math.max(0, lum));
		c.lum = o.invert ? 1 - lum : lum;
	}
	return { cols, rows, cells };
}

/** Pick characters: bright cells get dense glyphs (art drawn light-on-dark). */
/** solid: every visible cell gets a character (logos keep their whole shape). */
export function toChars(grid: Grid, ramp: string[], alphaCut: number, solid = false): string[][] {
	const out: string[][] = [];
	const n = ramp.length;
	for (let r = 0; r < grid.rows; r++) {
		const row: string[] = [];
		for (let c = 0; c < grid.cols; c++) {
			const cell = grid.cells[r * grid.cols + c];
			if (cell.a < alphaCut) { row.push(" "); continue; }
			const i = Math.min(n - 1, Math.floor(cell.lum * n));
			row.push(ramp[solid && n > 1 ? Math.max(1, i) : i]);
		}
		out.push(row);
	}
	return out;
}

export const toText = (rows: string[][]) => rows.map((r) => r.join("").replace(/\s+$/u, "")).join("\n");
