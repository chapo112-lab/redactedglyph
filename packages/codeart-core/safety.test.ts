import { expect, test } from "bun:test";
import { analyzeSet, scoreChar, isAmbiguous, type Measure } from "./safety";
const m = (ch: string, ink: number, extra: Partial<Measure> = {}): Measure => ({ ch, missing: false, width: 1, ambiguous: false, color: false, ink, spill: false, ...extra });

test("clean set scores good and sorts light to dark", () => {
	const r = analyzeSet([m("#", 0.3), m(".", 0.04), m("+", 0.15)]);
	expect(r.verdict).toBe("good");
	expect(r.ramp).toEqual([" ", ".", "+", "#"]);
	expect(r.cellScale).toBe(1);
});
test("missing glyph is poor and swapped for a look-alike", () => {
	const r = analyzeSet([m(".", 0.04), m("#", 0.3), m("ꙮ", 0.2, { missing: true })]);
	const c = r.chars.find((c) => c.ch === "ꙮ")!;
	expect(c.verdict).toBe("poor");
	expect(c.use).toBe("◉");
	expect(r.warnings.join(" ")).toContain("empty box");
});
test("double-wide character widens the grid when it has no look-alike", () => {
	const r = analyzeSet([m(".", 0.04), m("ᚠ", 0.2), m("🐉", 0.4, { width: 2, color: true })]);
	expect(r.cellScale).toBe(2);
	expect(r.warnings.join(" ")).toContain("columns");
});
test("emoji with a look-alike is swapped instead of resizing", () => {
	const r = analyzeSet([m(".", 0.04), m("🔥", 0.4, { width: 2, color: true })]);
	expect(r.ramp).toContain("▲");
	expect(r.cellScale).toBe(1);
});
test("keep exact leaves everything and warns", () => {
	const r = analyzeSet([m(".", 0.04), m("ꙮ", 0.2, { missing: true })], { substitute: true, resize: true, keepExact: true });
	expect(r.chars[1].use).toBe("ꙮ");
	expect(r.warnings.join(" ")).toContain("broken");
});
test("flat shading is called out", () => {
	const r = analyzeSet([m("a", 0.2), m("b", 0.21), m("c", 0.22)]);
	expect(r.score).toBeLessThan(100);
	expect(r.warnings.join(" ")).toContain("flat");
});
test("scores", () => {
	expect(scoreChar(m("x", 0.2, { missing: true })).verdict).toBe("poor");
	expect(scoreChar(m("☸", 0.3, { ambiguous: true })).verdict).toBe("ok");
	expect(isAmbiguous("☸")).toBe(true);
	expect(isAmbiguous("a")).toBe(false);
});
