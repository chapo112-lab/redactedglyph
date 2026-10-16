/** Headless card renders. Used by `glyph-card` and by the local batch button. */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { encodeGif, encodeShareGif } from "../packages/codeart-core/cards/gif";
import { paintCard, frameCountFor, type Bitmap, type CardCanvas, type MakeCanvas } from "../packages/codeart-core/cards/paint";
import { CARD_FPS, CARD_SIZES, GIF_SHARE_MAX_BYTES, gifExportSizes, type GifExportSize, type GifSizeId, type ResolvedCard } from "../packages/codeart-core/cards/presets";
import { safeId } from "../packages/codeart-core/cards/parse";

const make: MakeCanvas = (width, height) => createCanvas(width, height) as unknown as CardCanvas;

let fontsReady = false;
export function registerCardFonts() {
	if (fontsReady) return;
	const dir = fileURLToPath(new URL("../public/fonts/", import.meta.url));
	const files: [string, string][] = [
		["NotoSerif-Regular.ttf", "Noto Serif"],
		["NotoSerif-Bold.ttf", "Noto Serif"],
		["NotoSerif-Italic.ttf", "Noto Serif"],
		["Inter-Regular.ttf", "Inter"],
		["Inter-Medium.ttf", "Inter"],
		["Inter-SemiBold.ttf", "Inter"],
	];
	for (const [file, family] of files) {
		const path = join(dir, file);
		if (existsSync(path)) GlobalFonts.registerFromPath(path, family);
	}
	fontsReady = true;
}

export function defaultCardDir() {
	return join(homedir(), "Unsaid", "cards");
}

/** `homeOnly` is for the browser batch button, so a page can't write outside the home folder.
 * The CLI trusts the folder you pass. The id still can't escape that folder. */
export function cardOutDir(out: string, id: string, homeOnly = false): string {
	const root = resolve(out);
	if (homeOnly) {
		const home = homedir();
		if (root !== home && !root.startsWith(home + "/")) {
			throw new Error("The output folder has to live inside your home folder.");
		}
	}
	const dir = resolve(root, safeId(id));
	if (dir !== root && !dir.startsWith(root + "/")) throw new Error(`Bad output path for ${id}`);
	return dir;
}

function even(n: number) {
	return Math.max(2, Math.round(n / 2) * 2);
}

async function loadBitmap(path: string | undefined, base: string, warnings: string[], label: string): Promise<Bitmap | null> {
	if (!path) return null;
	const full = isAbsolute(path) ? path : resolve(base, path);
	if (!existsSync(full)) { warnings.push(`${label} not found: ${path}`); return null; }
	try { return await loadImage(full) as unknown as Bitmap; }
	catch { warnings.push(`Couldn't open ${label.toLowerCase()}: ${path}`); return null; }
}

function pixelsOf(canvas: CardCanvas): Uint8ClampedArray {
	const ctx = canvas.getContext("2d");
	return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

function ffmpegRaw(args: string[], frames: Uint8Array[]): Promise<void> {
	return new Promise((resolvePromise, reject) => {
		const ff = spawn("ffmpeg", args, { stdio: ["pipe", "ignore", "pipe"] });
		let err = "";
		ff.stderr?.on("data", (d) => { err += d.toString(); });
		ff.on("error", reject);
		ff.on("exit", (code) => (code === 0 ? resolvePromise() : reject(new Error(err.trim().split("\n").slice(-4).join(" ") || `ffmpeg exited ${code}`))));
		const stdin = ff.stdin!;
		const writeAt = (i: number) => {
			if (i >= frames.length) { stdin.end(); return; }
			const ok = stdin.write(frames[i]);
			if (ok) writeAt(i + 1);
			else stdin.once("drain", () => writeAt(i + 1));
		};
		writeAt(0);
	});
}

function clampedFrames(frames: Uint8Array[]): Uint8ClampedArray[] {
	return frames.map((f) => new Uint8ClampedArray(f.buffer, f.byteOffset, f.byteLength));
}

async function writeGifFile(frames: Uint8Array[], size: GifExportSize, fps: number, dir: string, warnings: string[]) {
	const file = join(dir, size.file);
	const delay = Math.round(1000 / fps);
	if (size.share) {
		const bytes = encodeShareGif(clampedFrames(frames), size.width, size.height, delay, GIF_SHARE_MAX_BYTES);
		writeFileSync(file, bytes);
		if (bytes.byteLength > GIF_SHARE_MAX_BYTES) {
			warnings.push(`Small GIF is ${(bytes.byteLength / 1_000_000).toFixed(1)} MB, over the 2 MB share target.`);
		}
		return;
	}
	let wrote = false;
	try {
		await ffmpegRaw([
			"-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${size.width}x${size.height}`, "-r", String(fps), "-i", "pipe:0",
			"-filter_complex", "[0:v]split[s0][s1];[s0]palettegen=stats_mode=diff:max_colors=128[p];[s1][p]paletteuse=dither=bayer",
			"-loop", "0", file,
		], frames);
		wrote = true;
	} catch { /* fall through to the pure-JS encoder */ }
	if (!wrote) writeFileSync(file, encodeGif(clampedFrames(frames), size.width, size.height, delay));
}

async function writeMp4(frames: Uint8Array[], width: number, height: number, fps: number, dir: string, warnings: string[]) {
	try {
		await ffmpegRaw([
			"-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${width}x${height}`, "-r", String(fps), "-i", "pipe:0",
			"-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-preset", "veryfast", "-crf", "18",
			join(dir, "loop.mp4"),
		], frames);
	} catch (e) {
		warnings.push(`MP4 skipped (${(e as Error).message.split("\n")[0]}). Install ffmpeg to get loop.mp4.`);
	}
}

export interface RenderOptions {
	out: string;
	baseDir?: string;
	scale?: number;
	fps?: number;
	gif?: boolean;
	mp4?: boolean;
	png?: boolean;
	/** full, small (480 wide), or both. A card's own gifSize wins. */
	gifSize?: GifSizeId;
	homeOnly?: boolean;
	onCard?: (id: string, index: number, total: number) => void;
}

export async function renderCards(cards: ResolvedCard[], opts: RenderOptions) {
	registerCardFonts();
	const warnings: string[] = [];
	const made: string[] = [];
	const scale = Math.min(1, Math.max(0.2, opts.scale ?? 1));
	const fps = opts.fps ?? CARD_FPS;
	const baseDir = opts.baseDir ?? opts.out;
	const wantGif = opts.gif !== false;
	const wantMp4 = opts.mp4 !== false;
	const wantPng = opts.png !== false;
	for (let n = 0; n < cards.length; n++) {
		const card = cards[n];
		opts.onCard?.(card.id, n, cards.length);
		const dir = cardOutDir(opts.out, card.id, opts.homeOnly === true);
		mkdirSync(dir, { recursive: true });
		const background = await loadBitmap(card.background, baseDir, warnings, "Background");
		const logo = await loadBitmap(card.logo, baseDir, warnings, "Logo");
		const assets = { background, logo };
		if (wantPng) {
			for (const size of CARD_SIZES) {
				const width = even(size.width * scale);
				const height = even(size.height * scale);
				const canvas = make(width, height);
				paintCard(canvas, card, assets, 0, 1, make);
				const file = scale === 1 ? size.file : `${width}x${height}.png`;
				writeFileSync(join(dir, file), (canvas as unknown as { toBuffer(m: "image/png"): Buffer }).toBuffer("image/png"));
			}
		}
		if (wantGif || wantMp4) {
			const gifSize = card.gifSize ?? opts.gifSize ?? "full";
			const sizes = gifExportSizes(wantGif ? gifSize : "full", scale);
			const count = frameCountFor(card.seconds, fps);
			const paintFrames = (width: number, height: number) => {
				const frames: Uint8Array[] = [];
				for (let f = 0; f < count; f++) {
					const canvas = make(width, height);
					paintCard(canvas, card, assets, f, count, make);
					const px = pixelsOf(canvas);
					frames.push(Buffer.from(px.buffer, px.byteOffset, px.byteLength));
				}
				return frames;
			};
			const full = sizes.find((s) => s.id === "full") ?? gifExportSizes("full", scale)[0];
			if (wantMp4 || (wantGif && sizes.some((s) => s.id === "full"))) {
				const frames = paintFrames(full.width, full.height);
				if (wantGif && sizes.some((s) => s.id === "full")) await writeGifFile(frames, full, fps, dir, warnings);
				if (wantMp4) await writeMp4(frames, full.width, full.height, fps, dir, warnings);
			}
			if (wantGif) {
				const small = sizes.find((s) => s.id === "small");
				if (small) await writeGifFile(paintFrames(small.width, small.height), small, fps, dir, warnings);
			}
		}
		if (card.notes) writeFileSync(join(dir, "notes.txt"), card.notes + "\n");
		writeFileSync(join(dir, "card.json"), JSON.stringify({
			id: card.id, text: card.text, subtitle: card.subtitle, handle: card.handle,
			preset: card.preset, inner: card.inner, scene: card.scene, seconds: card.seconds, notes: card.notes,
			lookAmount: card.lookAmount ?? 1, bgBrightness: card.bgBrightness ?? 1, bgOpacity: card.bgOpacity ?? 1,
			overlays: card.overlays ?? [], gifSize: card.gifSize ?? opts.gifSize ?? "full",
		}, null, 2));
		made.push(dir);
	}
	return { made, warnings };
}
