/** Screenshots for review. Needs the dev server on :8797 and Chrome.
 *   bun scripts/shots.ts <outdir> [scenario...] */
import { chromium, type Page } from "playwright-core";
import { existsSync } from "node:fs";
const out = process.argv[2] ?? "shots";
const only = process.argv.slice(3);
const exe = ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
const URL = process.env.GLYPH_URL ?? "http://127.0.0.1:8797/";
type Scene = (p: Page) => Promise<void>;
const tab = (p: Page, t: string) => p.click(`[data-tab="${t}"]`);
export const SCENES: Record<string, Scene> = {
	home: async () => {},
	help: async (p) => { await p.click("text=? Help"); },
	"p1-make-face": async (p) => {
		await p.setInputFiles("input[type=file]", "public/brand/code-face-full.webp");
		await p.click("text=Rainbow code");
		await p.fill("[data-proof=cols] >> xpath=.", "140").catch(() => {});
	},
	"p1-make-words": async (p) => {
		await p.selectOption("[data-proof=charset]", "blocks");
		await p.click("text=Use words");
		await p.click("text=Vapor");
	},
	"p1-make-clear": async (p) => {
		await p.setInputFiles("input[type=file]", "public/brand/code-face-full.webp");
		await p.selectOption("[data-proof=charset]", "braille");
		await p.click("text=Classic blue code");
		await p.check("text=See-through background");
	},
	"p2-runes-ok": async (p) => {
		await tab(p, "Characters");
		await p.fill("[data-proof=typed]", " ᚠᚢᚦᚨᚱ✝☪✡☸🔥ꙮ🐉");
		await p.click("[data-proof=use-typed]");
	},
	"p2-sets": async (p) => {
		await tab(p, "Characters");
		await p.click("[data-set=runes]");
		await p.evaluate(() => document.querySelector("section")!.scrollTo(0, 9999));
	},
	"p2-runes-art": async (p) => {
		await tab(p, "Characters");
		await p.fill("[data-proof=typed]", " ᚠᚢᚦᚨᚱ✝☪✡☸🔥ꙮ🐉");
		await p.click("[data-proof=use-typed]");
		await tab(p, "Make");
		await p.setInputFiles("input[type=file]", "public/brand/code-face-full.webp");
		await p.click("text=Rainbow code");
	},
	"p3-palettes": async (p) => {
		await tab(p, "Palettes");
		await p.click("text=Team-inspired (pro)");
	},
	"p3-search": async (p) => {
		await tab(p, "Palettes");
		await p.fill("[data-proof=palette-search]", "navy gold");
		await p.click(".pal >> nth=0");
	},
	"p3-art": async (p) => {
		await p.setInputFiles("input[type=file]", "public/brand/code-face-full.webp");
		await tab(p, "Palettes");
		await p.fill("[data-proof=palette-search]", "synthwave");
		await p.click(".pal >> nth=0");
		await p.check("text=By brightness (dark → light)");
		await tab(p, "Make");
		await p.selectOption("[data-proof=charset]", "ascii-long");
	},
	"p4-logo-both": async (p) => {
		await p.setInputFiles("input[type=file]", "scripts/fixtures/logo.svg");
		await p.click("[data-proof=logo-both]");
		await p.check("text=Show before / after");
		await p.click("text=Classic blue code");
	},
	"p4-logo-word": async (p) => {
		await p.setInputFiles("input[type=file]", "scripts/fixtures/logo.svg");
		await p.fill("[data-proof=logo-word]", "REDACTED");
		await p.click("text=Colors >> xpath=..").catch(() => {});
		await p.selectOption("select >> nth=1", "source");
		await p.check("text=Show before / after");
	},
	"p5-animate": async (p) => {
		await p.setInputFiles("input[type=file]", "public/brand/code-face-full.webp");
		await tab(p, "Animate");
		await p.check("[data-proof=pulse]");
		await p.fill("[data-proof=glitch]", "0.4").catch(() => {});
	},
	"p5-export": async (p) => {
		await p.setInputFiles("input[type=file]", "scripts/fixtures/logo.svg");
		await tab(p, "Export");
		await p.click("[data-proof=send]");
		await p.waitForSelector("[data-proof=sent]");
	},
	"p6-help": async (p) => {
		await p.setInputFiles("input[type=file]", "public/brand/code-face-full.webp");
		await tab(p, "Characters");
		await p.click("text=? Help");
	},
};
const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
for (const [name, fn] of Object.entries(SCENES)) {
	if (only.length && !only.includes(name)) continue;
	const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
	const errs: string[] = [];
	page.on("pageerror", (e) => errs.push(String(e)));
	await page.goto(URL);
	await page.waitForSelector("[data-proof=version]");
	await fn(page);
	await page.waitForTimeout(400);
	await page.screenshot({ path: `${out}/glyph-${name}.png` });
	console.log(name, errs.length ? "ERRORS: " + errs.join(" | ") : "ok");
	await page.close();
}
await browser.close();
void tab;
