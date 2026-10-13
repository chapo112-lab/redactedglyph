/** Logo helpers: clear the background, find outlines, fill with a word. Pure and tested. */
import type { Grid } from "./grid";

/** Make the background see-through: flood in from the edges over pixels close to the corner color. */
export function removeBackground(px: Uint8ClampedArray, w: number, h: number, tolerance = 40): Uint8ClampedArray {
	const out = new Uint8ClampedArray(px);
	const at = (x: number, y: number) => (y * w + x) * 4;
	// Already see-through around the edges? Then it has its own clear background.
	let clearEdges = 0;
	for (let x = 0; x < w; x++) { if (px[at(x, 0) + 3] < 20) clearEdges++; if (px[at(x, h - 1) + 3] < 20) clearEdges++; }
	if (clearEdges > w) return out;
	const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)];
	const bg = [0, 1, 2].map((k) => corners.reduce((s, i) => s + px[i + k], 0) / 4);
	const tol2 = tolerance * tolerance * 3;
	const close = (i: number) => (px[i] - bg[0]) ** 2 + (px[i + 1] - bg[1]) ** 2 + (px[i + 2] - bg[2]) ** 2 <= tol2;
	const seen = new Uint8Array(w * h);
	const stack: number[] = [];
	const push = (x: number, y: number) => { const p = y * w + x; if (!seen[p] && close(p * 4)) { seen[p] = 1; stack.push(p); } };
	for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
	for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
	while (stack.length) {
		const p = stack.pop()!;
		out[p * 4 + 3] = 0;
		const x = p % w, y = (p - x) / w;
		if (x > 0) push(x - 1, y);
		if (x < w - 1) push(x + 1, y);
		if (y > 0) push(x, y - 1);
		if (y < h - 1) push(x, y + 1);
	}
	return out;
}

/** Outline characters by edge direction. */
export const EDGE_CHARS = { h: "─", v: "│", d1: "╱", d2: "╲" };

/** For each cell, an outline character where the shape's edge runs, else "". */
export function edgeChars(grid: Grid, alphaCut: number): string[][] {
	const { cols, rows, cells } = grid;
	const A = (r: number, c: number) => (r < 0 || c < 0 || r >= rows || c >= cols ? 0 : cells[r * cols + c].a >= alphaCut ? 1 : 0);
	const out: string[][] = [];
	for (let r = 0; r < rows; r++) {
		const row: string[] = [];
		for (let c = 0; c < cols; c++) {
			if (!A(r, c)) { row.push(""); continue; }
			const gx = A(r - 1, c + 1) + 2 * A(r, c + 1) + A(r + 1, c + 1) - A(r - 1, c - 1) - 2 * A(r, c - 1) - A(r + 1, c - 1);
			const gy = A(r + 1, c - 1) + 2 * A(r + 1, c) + A(r + 1, c + 1) - A(r - 1, c - 1) - 2 * A(r - 1, c) - A(r - 1, c + 1);
			if (!gx && !gy) { row.push(""); continue; }
			// The edge runs at right angles to the gradient. Cells are about twice as tall as wide.
			const ang = ((Math.atan2(gy * 2, gx) * 180) / Math.PI + 180) % 180;
			const ch = ang < 22.5 || ang >= 157.5 ? EDGE_CHARS.v : ang < 67.5 ? EDGE_CHARS.d2 : ang < 112.5 ? EDGE_CHARS.h : EDGE_CHARS.d1;
			row.push(ch);
		}
		out.push(row);
	}
	return out;
}

export type LogoMode = "fill" | "trace" | "both";

/** Combine shading, outline and an optional word into the final characters. */
export function logoChars(fill: string[][], edges: string[][], mode: LogoMode, word = ""): string[][] {
	const letters = [...word.replace(/\s+/g, "")];
	let k = 0;
	return fill.map((row, r) =>
		row.map((ch, c) => {
			const e = edges[r]?.[c] ?? "";
			if (mode === "trace") return e || " ";
			if (mode === "both" && e) return e;
			if (ch === " " || !letters.length) return ch;
			return letters[k++ % letters.length];
		}),
	);
}
