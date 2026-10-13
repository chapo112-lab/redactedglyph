import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { saveSticker } from "./mosh-bridge";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
test("saves the PNG and indexes it, never overwriting", () => {
	const dir = mkdtempSync(join(tmpdir(), "stk-"));
	const a = saveSticker({ name: "../code face!", png: PNG, text: "#" }, dir);
	const b = saveSticker({ name: "../code face!", png: PNG }, dir);
	expect(a).toBe(join(dir, "code-face.png"));
	expect(b).toBe(join(dir, "code-face-2.png"));
	expect(existsSync(a)).toBe(true);
	expect(JSON.parse(readFileSync(join(dir, "index.json"), "utf8")).length).toBe(2);
});
test("rejects anything that isn't a PNG", () => {
	expect(() => saveSticker({ png: "data:text/html;base64,AAAA" }, tmpdir())).toThrow();
});
