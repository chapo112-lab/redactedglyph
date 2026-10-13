import { expect, test } from "bun:test";
import { removeBackground, edgeChars, logoChars } from "./logo";
import { sampleGrid, toChars, toText, defaultGrid } from "./grid";

function square(w: number, h: number, bg: number[], fg: number[], pad: number) {
	const px = new Uint8ClampedArray(w * h * 4);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
		const inside = x >= pad && x < w - pad && y >= pad && y < h - pad;
		px.set(inside ? fg : bg, (y * w + x) * 4);
	}
	return px;
}
test("white background becomes see-through, the logo stays", () => {
	const px = removeBackground(square(20, 20, [255, 255, 255, 255], [200, 0, 0, 255], 5), 20, 20, 30);
	expect(px[3]).toBe(0);
	expect(px[(10 * 20 + 10) * 4 + 3]).toBe(255);
});
test("a logo that is already see-through is left alone", () => {
	const src = square(10, 10, [0, 0, 0, 0], [255, 0, 0, 255], 3);
	expect(removeBackground(src, 10, 10)).toEqual(src);
});
test("trace draws only the outline; fill with a word repeats the letters", () => {
	const px = square(40, 40, [0, 0, 0, 0], [255, 255, 255, 255], 8);
	const o = { ...defaultGrid(), cols: 10, cellAspect: 1, contrast: 1 };
	const g = sampleGrid(px, 40, 40, o);
	const fill = toChars(g, [..." #"], o.alphaCut);
	const edges = edgeChars(g, o.alphaCut);
	const trace = toText(logoChars(fill, edges, "trace"));
	expect(trace).toContain("─");
	expect(trace).toContain("│");
	expect(trace.split("\n")[4].trim().startsWith("│")).toBe(true);
	const word = toText(logoChars(fill, edges, "fill", "AB"));
	expect(word).toContain("ABAB");
	expect(word).not.toContain("#");
});
