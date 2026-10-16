/** Fit a confession onto the card so the type stays large enough to read. */

export interface FitResult {
	fontPx: number;
	lines: string[];
	lineHeight: number;
}

const WIDTH_FACTOR = 0.5;

export function measureApprox(text: string, fontPx: number): number {
	return text.length * fontPx * WIDTH_FACTOR;
}

/** Break a long token so one word can't run off the card. */
function breakWord(word: string, maxWidth: number, fontPx: number, measure: (s: string, px: number) => number): string[] {
	if (measure(word, fontPx) <= maxWidth) return [word];
	const parts: string[] = [];
	let cur = "";
	for (const ch of word) {
		const next = cur + ch;
		if (cur && measure(next, fontPx) > maxWidth) {
			parts.push(cur);
			cur = ch;
		} else cur = next;
	}
	if (cur) parts.push(cur);
	return parts;
}

export function wrapText(
	text: string,
	maxWidth: number,
	fontPx: number,
	measure: (s: string, px: number) => number = measureApprox,
): string[] {
	const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
	const lines: string[] = [];
	let cur = "";
	const push = (s: string) => { if (s) lines.push(s); };
	for (const word of words) {
		const bits = breakWord(word, maxWidth, fontPx, measure);
		for (const bit of bits) {
			const next = cur ? `${cur} ${bit}` : bit;
			if (cur && measure(next, fontPx) > maxWidth) {
				push(cur);
				cur = bit;
			} else cur = next;
		}
	}
	push(cur);
	return lines.length ? lines : [""];
}

export function fitConfession(
	text: string,
	maxWidth: number,
	maxHeight: number,
	measure: (s: string, px: number) => number = measureApprox,
): FitResult {
	const clean = text.replace(/\s+/g, " ").trim();
	const start = Math.max(28, Math.min(86, Math.round(maxWidth * 0.09)));
	const min = Math.max(20, Math.round(maxWidth * 0.028));
	let fontPx = start;
	let lines = wrapText(clean, maxWidth, fontPx, measure);
	const heightOf = (px: number, n: number) => n * px * 1.2;
	while (fontPx > min && (heightOf(fontPx, lines.length) > maxHeight || lines.some((l) => measure(l, fontPx) > maxWidth + 1))) {
		fontPx -= 2;
		lines = wrapText(clean, maxWidth, fontPx, measure);
	}
	return { fontPx, lines, lineHeight: fontPx * 1.2 };
}

export function cardMetrics(width: number, height: number) {
	const portrait = height > width * 1.02;
	const pad = Math.round(width * (portrait ? 0.072 : 0.068));
	return {
		portrait,
		pad,
		textWidth: width - pad * 2,
		textMaxHeight: height * (portrait ? 0.42 : 0.36),
		centerY: height * (portrait ? 0.5 : 0.48),
		brandY: Math.round(pad * 1.15),
		footerY: height - Math.round(pad * 0.78),
		logo: Math.round(width * 0.086),
	};
}
