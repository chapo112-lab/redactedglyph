import { expect, test } from "bun:test";
import { animateChars, defaultAnim, frameCount, pulseAt, beatsPerLoop } from "./animate";
import { toSvg } from "./svg";

const art = [[" ", ".", "#"], ["#", "#", "."]];
test("same frame, same picture; spaces stay spaces", () => {
	const o = { ...defaultAnim(), shimmer: 1 };
	expect(animateChars(art, [" ", ".", "#"], o, 3)).toEqual(animateChars(art, [" ", ".", "#"], o, 3));
	expect(animateChars(art, [" ", ".", "#"], o, 3)[0][0]).toBe(" ");
});
test("pulse hits on whole beats so the loop is seamless", () => {
	const o = { ...defaultAnim(), pulse: true, bpm: 120, seconds: 2, fps: 20 };
	expect(frameCount(o)).toBe(40);
	expect(beatsPerLoop(o)).toBe(4);
	expect(pulseAt(o, 0)).toBeCloseTo(pulseAt(o, 10));
	expect(pulseAt(o, 0)).toBeGreaterThan(pulseAt(o, 5));
});
test("svg has one text per visible character and escapes", () => {
	const svg = toSvg([["<", " ", "&"]], () => "#fff", { cellW: 6, cellH: 12, fontPx: 10, font: 'a "b"', background: null, bold: false, glow: 0 });
	expect(svg.match(/<text /g)!.length).toBe(2);
	expect(svg).toContain("&lt;");
	expect(svg).toContain("&amp;");
	expect(svg).toContain("&quot;b&quot;");
	expect(svg).not.toContain("<rect");
});
