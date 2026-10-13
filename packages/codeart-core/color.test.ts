import { expect, test } from "bun:test";
import { mix, hexToRgb, colorizer, defaultColor } from "./color";
test("mix blends stops", () => {
	expect(mix(["#000000", "#ffffff"], 0.5)).toBe("#808080");
	expect(mix(["#ff0000"], 0.3)).toBe("#ff0000");
	expect(hexToRgb("#0f0")).toEqual([0, 255, 0]);
});
test("source mode uses the picture's color", () => {
	const f = colorizer({ ...defaultColor(), mode: "source" });
	expect(f({ lum: 1, a: 1, r: 255, g: 0, b: 0 }, 0, 0, 1, 1)).toBe("#ff0000");
});
test("brightness mode maps dark to first stop", () => {
	const f = colorizer({ ...defaultColor(), mode: "brightness", palette: ["#000000", "#ffffff"] });
	expect(f({ lum: 0, a: 1, r: 0, g: 0, b: 0 }, 0, 0, 1, 1)).toBe("#000000");
});
