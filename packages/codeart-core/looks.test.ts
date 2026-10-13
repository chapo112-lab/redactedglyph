import { expect, test } from "bun:test";
import { LOOKS, lookById, seeded, hashText } from "./looks";
test("looks have unique ids and a fallback", () => {
	expect(new Set(LOOKS.map((l) => l.id)).size).toBe(LOOKS.length);
	expect(lookById("nope").id).toBe("classic-blue");
});
test("seeded random is repeatable", () => {
	const a = seeded(hashText("x")), b = seeded(hashText("x"));
	expect([a(), a()]).toEqual([b(), b()]);
});
