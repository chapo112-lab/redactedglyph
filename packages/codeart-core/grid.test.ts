import { expect, test } from "bun:test";
import { sampleGrid, toChars, toText, defaultGrid } from "./grid";
function img(w: number, h: number, f: (x: number, y: number) => [number, number, number, number]) {
	const px = new Uint8ClampedArray(w * h * 4);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(f(x, y), (y * w + x) * 4);
	return px;
}
test("grid keeps the picture's shape", () => {
	const g = sampleGrid(img(100, 100, () => [255, 255, 255, 255]), 100, 100, { ...defaultGrid(), cols: 20 });
	expect(g.cols).toBe(20);
	expect(g.rows).toBe(10); // cells are twice as tall as wide
});
test("bright maps to dense, dark to light, clear to space", () => {
	const px = img(30, 10, (x) => (x < 10 ? [0, 0, 0, 255] : x < 20 ? [255, 255, 255, 255] : [255, 255, 255, 0]));
	const o = { ...defaultGrid(), cols: 3, cellAspect: 1, contrast: 1 };
	const rows = toChars(sampleGrid(px, 30, 10, o), [..." .#"], o.alphaCut);
	expect(toText(rows)).toBe(" #");
});
test("invert flips it", () => {
	const px = img(10, 10, () => [0, 0, 0, 255]);
	const o = { ...defaultGrid(), cols: 1, cellAspect: 1, contrast: 1, invert: true };
	expect(toChars(sampleGrid(px, 10, 10, o), [..." #"], 0)[0][0]).toBe("#");
});
test("auto levels stretch a dim picture", () => {
	const px = img(20, 10, (x) => (x < 10 ? [20, 20, 20, 255] : [60, 60, 60, 255]));
	const o = { ...defaultGrid(), cols: 2, cellAspect: 1, contrast: 1 };
	expect(toText(toChars(sampleGrid(px, 20, 10, o), [..." .#"], 0))).toBe(" #");
});
test("solid mode never leaves a visible cell blank", () => {
	const px = img(10, 10, () => [0, 0, 0, 255]);
	const o = { ...defaultGrid(), cols: 1, cellAspect: 1, contrast: 1 };
	expect(toChars(sampleGrid(px, 10, 10, o), [..." .#"], 0, true)[0][0]).toBe(".");
});
