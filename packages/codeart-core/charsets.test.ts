import { expect, test } from "bun:test";
import { CHARSETS } from "./charsets";
test("40+ sets with unique ids, each starting with a blank", () => {
	expect(CHARSETS.length).toBeGreaterThanOrEqual(40);
	expect(new Set(CHARSETS.map((c) => c.id)).size).toBe(CHARSETS.length);
	for (const c of CHARSETS) expect(c.chars[0] === " " || c.chars[0] === "\u2800").toBe(true);
});
