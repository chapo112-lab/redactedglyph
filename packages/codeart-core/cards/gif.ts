import { GIFEncoder, quantize, applyPalette } from "gifenc/dist/gifenc.esm.js";

/** Looping GIF from RGBA frames. `repeat: 0` plays forever. Each frame keeps its own palette. */
export function encodeGif(frames: Uint8ClampedArray[], width: number, height: number, delayMs: number, maxColors = 128): Uint8Array {
	if (!frames.length) throw new Error("No frames to encode");
	const colors = Math.max(2, Math.min(256, maxColors | 0));
	const gif = GIFEncoder();
	frames.forEach((data, i) => {
		const palette = quantize(data, colors);
		const index = applyPalette(data, palette);
		gif.writeFrame(index, width, height, { palette, delay: delayMs, repeat: i === 0 ? 0 : undefined });
	});
	gif.finish();
	return gif.bytes();
}

function sampleFrames(frames: Uint8ClampedArray[]): Uint8ClampedArray {
	const target = 40_000;
	const total = frames.reduce((n, f) => n + f.length / 4, 0);
	const stride = Math.max(1, Math.floor(total / target));
	const sample = new Uint8ClampedArray(Math.ceil(total / stride) * 4);
	let o = 0;
	for (const frame of frames) {
		for (let p = 0; p < frame.length; p += stride * 4) {
			sample[o++] = frame[p];
			sample[o++] = frame[p + 1];
			sample[o++] = frame[p + 2];
			sample[o++] = 255;
		}
	}
	return sample.subarray(0, o);
}

function stepped(frames: Uint8ClampedArray[], step: number): Uint8ClampedArray[] {
	if (step <= 1) return frames;
	const out: Uint8ClampedArray[] = [];
	for (let i = 0; i < frames.length; i += step) out.push(frames[i]);
	return out.length ? out : [frames[0]];
}

/** One shared palette so a looping share GIF stays small. Later frames omit a local palette. */
function encodeShared(frames: Uint8ClampedArray[], width: number, height: number, delayMs: number, maxColors: number): Uint8Array {
	const palette = quantize(sampleFrames(frames), Math.max(2, Math.min(256, maxColors | 0)));
	const gif = GIFEncoder();
	frames.forEach((data, i) => {
		const index = applyPalette(data, palette);
		gif.writeFrame(index, width, height, {
			palette: i === 0 ? palette : null,
			delay: delayMs,
			repeat: i === 0 ? 0 : undefined,
		});
	});
	gif.finish();
	return gif.bytes();
}

/**
 * Small share GIF. Tries a shared palette, then fewer colors, then fewer frames
 * (with a longer delay, so the loop stays the same length) until it fits.
 */
export function encodeShareGif(
	frames: Uint8ClampedArray[],
	width: number,
	height: number,
	delayMs: number,
	maxBytes = 2_000_000,
): Uint8Array {
	if (!frames.length) throw new Error("No frames to encode");
	const passes: { colors: number; step: number }[] = [
		{ colors: 72, step: 1 },
		{ colors: 48, step: 1 },
		{ colors: 32, step: 1 },
		{ colors: 20, step: 1 },
		{ colors: 32, step: 2 },
		{ colors: 20, step: 3 },
	];
	let best: Uint8Array | null = null;
	for (const pass of passes) {
		const subset = stepped(frames, pass.step);
		let bytes: Uint8Array;
		try { bytes = encodeShared(subset, width, height, delayMs * pass.step, pass.colors); }
		catch { continue; }
		if (!best || bytes.byteLength < best.byteLength) best = bytes;
		if (bytes.byteLength <= maxBytes) return bytes;
	}
	if (!best) return encodeGif(frames, width, height, delayMs, 32);
	return best;
}
