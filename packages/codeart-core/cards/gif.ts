import { GIFEncoder, quantize, applyPalette } from "gifenc/dist/gifenc.esm.js";

/** Looping GIF from RGBA frames. `repeat: 0` plays forever. */
export function encodeGif(frames: Uint8ClampedArray[], width: number, height: number, delayMs: number): Uint8Array {
	if (!frames.length) throw new Error("No frames to encode");
	const gif = GIFEncoder();
	frames.forEach((data, i) => {
		const palette = quantize(data, 128);
		const index = applyPalette(data, palette);
		gif.writeFrame(index, width, height, { palette, delay: delayMs, repeat: i === 0 ? 0 : undefined });
	});
	gif.finish();
	return gif.bytes();
}
