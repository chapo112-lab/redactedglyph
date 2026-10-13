/** Animation: everything is a function of the frame number, so loops are seamless and repeatable. */
import { seeded } from "./looks";

export interface AnimOptions {
	scroll: boolean; // rainbow / palette colors travel through the art
	shimmer: number; // 0..1 share of characters that flicker to a neighbor in the ramp
	glitch: number; // 0..1 chance a row slips sideways each frame
	pulse: boolean; // glow throbs on the beat
	bpm: number;
	seconds: number;
	fps: number;
}
export const defaultAnim = (): AnimOptions => ({ scroll: true, shimmer: 0.15, glitch: 0, pulse: false, bpm: 120, seconds: 2, fps: 20 });

export const frameCount = (o: AnimOptions) => Math.max(1, Math.round(o.seconds * o.fps));

/** Pulse that lands exactly on the loop: whole beats per loop. */
export function beatsPerLoop(o: AnimOptions) {
	return Math.max(1, Math.round((o.bpm / 60) * o.seconds));
}
export function pulseAt(o: AnimOptions, frame: number): number {
	if (!o.pulse) return 1;
	const u = (frame / frameCount(o)) * beatsPerLoop(o);
	const phase = u - Math.floor(u);
	return 1 + 1.6 * Math.exp(-phase * 6); // sharp hit, quick decay
}

export function animateChars(chars: string[][], ramp: string[], o: AnimOptions, frame: number): string[][] {
	if (!o.shimmer && !o.glitch) return chars;
	const rnd = seeded(1 + frame * 7919);
	return chars.map((row) => {
		let out = row;
		if (o.shimmer) {
			out = out.map((ch) => {
				if (ch === " " || rnd() > o.shimmer) return ch;
				const i = ramp.indexOf(ch);
				if (i < 1) return ch;
				const j = Math.max(1, Math.min(ramp.length - 1, i + (rnd() < 0.5 ? -1 : 1)));
				return ramp[j];
			});
		}
		if (o.glitch && rnd() < o.glitch * 0.25) {
			const k = Math.round((rnd() - 0.5) * 8);
			out = k > 0 ? [...Array(k).fill(" "), ...out.slice(0, out.length - k)] : k < 0 ? [...out.slice(-k), ...Array(-k).fill(" ")] : out;
		}
		return out;
	});
}
