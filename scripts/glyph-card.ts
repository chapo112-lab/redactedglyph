#!/usr/bin/env bun
/** Headless Unsaid card batch.
 *   glyph-card --in requests.json --out dir
 *   glyph-card --text "..." --preset "Color Peel" --out dir --id one
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseCards, CardParseError, safeId } from "../packages/codeart-core/cards/parse";
import { resolveOverlays } from "../packages/codeart-core/cards/overlays";
import { clampBrightness, clampLook, clampOpacity, clampSeconds, resolveGifSize, resolveInner, resolvePreset, resolveScene, type ResolvedCard } from "../packages/codeart-core/cards/presets";
import { defaultCardDir, renderCards } from "../server/render-cards";

function arg(name: string): string | undefined {
	const i = process.argv.indexOf(name);
	if (i < 0) return undefined;
	const v = process.argv[i + 1];
	if (!v || v.startsWith("--")) return undefined;
	return v;
}
function flag(name: string) { return process.argv.includes(name); }

function fail(msg: string): never {
	console.error(msg);
	process.exit(1);
}

if (flag("--help") || flag("-h")) {
	console.log(`glyph-card — Unsaid prompt cards

  glyph-card --in requests.json --out dir
  glyph-card --in requests.csv --out dir
  glyph-card --text "I never sent it." --preset "HOLOGRAPHIC GHOST" --out dir

  --id         folder name for a single --text card
  --subtitle   optional second line
  --handle     defaults to @el_chapo_GB
  --scene      dusk, void, booth, aurora, signal, rain, paper, static
  --inner      a second look layered inside HOLOGRAPHIC GHOST
  --seconds    2, 3, or 4
  --scale      1 is full size (1080). Lower is a draft.
  --size       full (1080 wide), small (480 wide, under 2 MB), or both
  --look-amount   0 to 1. How strong the look is. 1 is the default.
  --bg-brightness 0 to 2. 1 is the usual veil. Higher shows a dim photo.
  --bg-opacity    0 to 1. How much the background photo covers the scene.
  --overlays   stackable, e.g. scanlines:0.4,grain,vignette:0.5
  --no-gif     skip the loop GIF
  --no-mp4     skip the loop MP4
  --no-png     skip the stills
`);
	process.exit(0);
}

const file = arg("--in");
const out = resolve(arg("--out") ?? defaultCardDir());
let cards: ResolvedCard[];
let baseDir = out;
try {
	if (file) {
		const abs = resolve(file);
		baseDir = dirname(abs);
		const kind = abs.toLowerCase().endsWith(".csv") ? "csv" as const : file.toLowerCase().endsWith(".json") ? "json" as const : undefined;
		cards = parseCards(readFileSync(abs, "utf8"), kind);
	} else if (arg("--text")) {
		const preset = resolvePreset(arg("--preset") ?? "holographic-ghost");
		if (!preset) fail(`Unknown preset "${arg("--preset")}".`);
		cards = [{
			id: safeId(arg("--id") ?? "card"),
			text: arg("--text")!.slice(0, 600),
			subtitle: arg("--subtitle") ?? "",
			handle: arg("--handle") ?? "",
			preset,
			inner: resolveInner(arg("--inner")),
			scene: resolveScene(arg("--scene")),
			notes: arg("--notes") ?? "",
			seconds: clampSeconds(arg("--seconds") ? Number(arg("--seconds")) : undefined),
			background: arg("--background"),
			logo: arg("--logo"),
			lookAmount: arg("--look-amount") ? clampLook(Number(arg("--look-amount"))) : undefined,
			bgBrightness: arg("--bg-brightness") ? clampBrightness(Number(arg("--bg-brightness"))) : undefined,
			bgOpacity: arg("--bg-opacity") ? clampOpacity(Number(arg("--bg-opacity"))) : undefined,
			overlays: arg("--overlays") ? resolveOverlays(arg("--overlays")) : undefined,
			gifSize: arg("--size") ? resolveGifSize(arg("--size")) : undefined,
		}];
	} else fail("Give --in requests.json or --text \"...\". Try glyph-card --help");
} catch (e) {
	fail(e instanceof CardParseError ? e.message : (e as Error).message);
}

const scale = arg("--scale") ? Number(arg("--scale")) : 1;
console.log(`glyph-card: ${cards.length} card${cards.length === 1 ? "" : "s"} → ${out}`);
const result = await renderCards(cards, {
	out,
	baseDir,
	scale: Number.isFinite(scale) ? scale : 1,
	gif: !flag("--no-gif"),
	mp4: !flag("--no-mp4"),
	png: !flag("--no-png"),
	gifSize: arg("--size") ? resolveGifSize(arg("--size")) : "full",
	onCard: (id, index, total) => console.log(`  ${index + 1}/${total}  ${id}`),
});
for (const w of result.warnings) console.warn(`  warning: ${w}`);
console.log(`Done. ${result.made.length} folder${result.made.length === 1 ? "" : "s"}.`);
