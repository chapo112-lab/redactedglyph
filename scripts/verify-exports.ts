/** Clicks every export and checks the downloaded files. Needs the dev server and Chrome. */
import { chromium } from "playwright-core";
import { existsSync, statSync, readFileSync } from "node:fs";
const exe = ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
const URL = process.env.GLYPH_URL ?? "http://127.0.0.1:8797/";
const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
const page = await ctx.newPage();
page.setDefaultTimeout(60000);
await page.goto(URL);
await page.setInputFiles("input[type=file]", "scripts/fixtures/logo.svg");
await page.click('[data-tab="Animate"]');
await page.click('[data-tab="Export"]');
await page.click("text=512");
let fail = 0;
for (const [label, sel, check] of [
	["PNG", ".fmt:has-text('Still picture') button", (b: Buffer) => b.subarray(1, 4).toString() === "PNG"],
	["See-through PNG", ".fmt:has-text('For stickers') button", (b: Buffer) => b.subarray(1, 4).toString() === "PNG" && b[25] === 6],
	["GIF", "[data-proof=gif]", (b: Buffer) => b.subarray(0, 6).toString() === "GIF89a"],
	["SVG", ".fmt:has-text('Real text') button", (b: Buffer) => b.toString().startsWith("<svg") && b.toString().includes("<text")],
	["TXT", ".fmt:has-text('Copy and paste') button", (b: Buffer) => b.toString().trim().length > 50],
	["Video", ".fmt:has-text('Records in real time') button", (b: Buffer) => b.length > 1000],
] as const) {
	const [dl] = await Promise.all([page.waitForEvent("download"), page.click(sel)]);
	const path = await dl.path();
	const buf = readFileSync(path!);
	const ok = check(buf);
	if (!ok) fail++;
	console.log(`${ok ? "ok  " : "FAIL"} ${label.padEnd(16)} ${dl.suggestedFilename()} ${statSync(path!).size} bytes`);
}
await page.click("[data-proof=send]");
await page.waitForSelector("[data-proof=sent]");
console.log("ok   Send to Mosh    ", (await page.textContent("[data-proof=sent] code"))?.trim());
await browser.close();
process.exit(fail ? 1 : 0);
