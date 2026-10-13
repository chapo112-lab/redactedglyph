import { GIFEncoder, quantize, applyPalette } from "gifenc";
import { app, build } from "./state.svelte";
import { drawFrame, fontForWidth, svgFor, textFor } from "./frames";
import { frameCount } from "../../packages/codeart-core/animate";
import { canvasBlob, downloadBlob, baseName } from "./download";

const nameOf = () => baseName(app.source?.name ?? "glyph");
type Progress = (done: number, of: number) => void;

function still(width: number, clear: boolean) {
	const b = build()!;
	const c = document.createElement("canvas");
	drawFrame(c, b, 0, clear, fontForWidth(b, width));
	return c;
}

export async function exportPng(width: number, clear: boolean) {
	downloadBlob(await canvasBlob(still(width, clear)), `${nameOf()}${clear ? "-clear" : ""}-${width}.png`);
}
export function exportSvg(width: number, clear: boolean) {
	downloadBlob(new Blob([svgFor(build()!, clear, width)], { type: "image/svg+xml" }), `${nameOf()}.svg`);
}
export function exportTxt() {
	downloadBlob(new Blob([textFor(build()!) + "\n"], { type: "text/plain;charset=utf-8" }), `${nameOf()}.txt`);
}

export async function exportGif(width: number, clear: boolean, progress: Progress) {
	const b = build()!;
	const n = frameCount(app.anim);
	const c = document.createElement("canvas");
	const font = fontForWidth(b, width);
	const gif = GIFEncoder();
	const delay = Math.round(1000 / app.anim.fps);
	for (let f = 0; f < n; f++) {
		drawFrame(c, b, f, clear, font);
		const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
		const palette = clear ? quantize(data, 256, { format: "rgba4444", oneBitAlpha: true }) : quantize(data, 256);
		const index = applyPalette(data, palette, clear ? "rgba4444" : "rgb565");
		const transparentIndex = clear ? palette.findIndex((p: number[]) => p[3] === 0) : -1;
		gif.writeFrame(index, c.width, c.height, { palette, delay, transparent: transparentIndex >= 0, transparentIndex: Math.max(0, transparentIndex), dispose: clear ? 2 : -1 });
		progress(f + 1, n);
		if (f % 4 === 3) await new Promise((r) => setTimeout(r));
	}
	gif.finish();
	downloadBlob(new Blob([gif.bytes()], { type: "image/gif" }), `${nameOf()}.gif`);
}

/** Video: MP4 where the browser can record it (Chrome, Safari), otherwise WebM. Played in real time. */
export function videoType(): { mime: string; ext: string } | null {
	if (typeof MediaRecorder === "undefined") return null;
	for (const [mime, ext] of [["video/mp4;codecs=avc1", "mp4"], ["video/mp4", "mp4"], ["video/webm;codecs=vp9", "webm"], ["video/webm", "webm"]] as const)
		if (MediaRecorder.isTypeSupported(mime)) return { mime, ext };
	return null;
}
export async function exportVideo(width: number, loops: number, progress: Progress) {
	const kind = videoType();
	if (!kind) throw new Error("This browser can't record video. Try Chrome.");
	const b = build()!;
	const c = document.createElement("canvas");
	const font = fontForWidth(b, width);
	drawFrame(c, b, 0, false, font);
	// Most players need even sizes.
	const stream = c.captureStream(app.anim.fps);
	const rec = new MediaRecorder(stream, { mimeType: kind.mime, videoBitsPerSecond: 8_000_000 });
	const chunks: Blob[] = [];
	rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
	const done = new Promise<void>((r) => (rec.onstop = () => r()));
	rec.start();
	const n = frameCount(app.anim) * loops;
	for (let f = 0; f < n; f++) {
		drawFrame(c, b, f % frameCount(app.anim), false, font);
		progress(f + 1, n);
		await new Promise((r) => setTimeout(r, 1000 / app.anim.fps));
	}
	rec.stop();
	await done;
	downloadBlob(new Blob(chunks, { type: kind.mime.split(";")[0] }), `${nameOf()}.${kind.ext}`);
}

/** Save a see-through sticker into ~/Moshes/stickers for redactedMosh, and onto the clipboard. */
export async function sendToMosh(width = 1080): Promise<string> {
	const c = still(width, true);
	const png = c.toDataURL("image/png");
	const name = (app.source?.name ? baseName(app.source.name) : "glyph") + "-" + app.color.look;
	const res = await fetch("/api/send-to-mosh", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ name, png, text: textFor(build()!), look: app.color.look }),
	});
	if (!res.ok) throw new Error((await res.text()) || "Couldn't save the sticker");
	const { path } = await res.json();
	try {
		const blob = await canvasBlob(c);
		await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
	} catch { /* clipboard is optional */ }
	return path as string;
}
