/** Browser exports for Card Maker. The stills and the loop use the same painter as the CLI. */
import { downloadBlob } from "../download";
import { encodeGif } from "../../../packages/codeart-core/cards/gif";
import { frameCountFor, paintCard, type Bitmap, type CardAssets, type CardCanvas, type MakeCanvas } from "../../../packages/codeart-core/cards/paint";
import { CARD_FPS, CARD_SIZES, type CardSizeId, type ResolvedCard } from "../../../packages/codeart-core/cards/presets";

export const makeCanvas: MakeCanvas = (width, height) => {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	if (!ctx) throw new Error("This browser can't draw the card.");
	return canvas as unknown as CardCanvas;
};

export function loadImageFile(file: File): Promise<Bitmap> {
	return new Promise((ok, bad) => {
		const url = URL.createObjectURL(file);
		const img = new Image();
		img.onload = () => ok(img);
		img.onerror = () => { URL.revokeObjectURL(url); bad(new Error(`Couldn't open ${file.name}`)); };
		img.src = url;
	});
}

export async function fontsReady() {
	if (!document.fonts) return;
	await document.fonts.load('600 64px "Noto Serif"');
	await document.fonts.load('600 28px Inter');
}

function canvasFor(width: number, height: number) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	return canvas;
}

async function pngBlob(canvas: HTMLCanvasElement) {
	const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
	if (!blob) throw new Error("Couldn't make the PNG");
	return blob;
}

export async function exportCardPng(card: ResolvedCard, assets: CardAssets, sizeId: CardSizeId) {
	const size = CARD_SIZES.find((s) => s.id === sizeId)!;
	const canvas = canvasFor(size.width, size.height);
	paintCard(canvas as unknown as CardCanvas, card, assets, 0, 1, makeCanvas);
	downloadBlob(await pngBlob(canvas), `${card.id}-${size.file}`);
}

export async function exportCardGif(card: ResolvedCard, assets: CardAssets, progress: (done: number, total: number) => void) {
	const { width, height } = CARD_SIZES[0];
	const n = frameCountFor(card.seconds, CARD_FPS);
	const frames: Uint8ClampedArray[] = [];
	for (let f = 0; f < n; f++) {
		const canvas = canvasFor(width, height);
		paintCard(canvas as unknown as CardCanvas, card, assets, f, n, makeCanvas);
		frames.push(canvas.getContext("2d")!.getImageData(0, 0, width, height).data);
		progress(f + 1, n);
		await new Promise((r) => setTimeout(r));
	}
	const bytes = encodeGif(frames, width, height, Math.round(1000 / CARD_FPS));
	const copy = new Uint8Array(bytes.byteLength);
	copy.set(bytes);
	downloadBlob(new Blob([copy], { type: "image/gif" }), `${card.id}-loop.gif`);
}

function videoKind(): { mime: string; ext: string } | null {
	if (typeof MediaRecorder === "undefined") return null;
	for (const [mime, ext] of [["video/mp4;codecs=avc1", "mp4"], ["video/mp4", "mp4"], ["video/webm;codecs=vp9", "webm"], ["video/webm", "webm"]] as const)
		if (MediaRecorder.isTypeSupported(mime)) return { mime, ext };
	return null;
}

export function cardVideoLabel() {
	return videoKind()?.ext ?? null;
}

export async function exportCardVideo(card: ResolvedCard, assets: CardAssets, progress: (done: number, total: number) => void) {
	const kind = videoKind();
	if (!kind) throw new Error("This browser can't record video. Try Chrome, or use glyph-card for the MP4.");
	const { width, height } = CARD_SIZES[0];
	const n = frameCountFor(card.seconds, CARD_FPS);
	const canvas = canvasFor(width, height);
	paintCard(canvas as unknown as CardCanvas, card, assets, 0, n, makeCanvas);
	const stream = canvas.captureStream(CARD_FPS);
	const rec = new MediaRecorder(stream, { mimeType: kind.mime, videoBitsPerSecond: 8_000_000 });
	const chunks: Blob[] = [];
	rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
	const done = new Promise<void>((r) => (rec.onstop = () => r()));
	rec.start();
	for (let f = 0; f < n; f++) {
		paintCard(canvas as unknown as CardCanvas, card, assets, f, n, makeCanvas);
		progress(f + 1, n);
		await new Promise((r) => setTimeout(r, 1000 / CARD_FPS));
	}
	rec.stop();
	await done;
	downloadBlob(new Blob(chunks, { type: kind.mime.split(";")[0] }), `${card.id}-loop.${kind.ext}`);
}
