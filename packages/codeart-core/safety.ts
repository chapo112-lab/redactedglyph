/** Character safety: decide which characters will draw cleanly, score them, and fix the set.
 * The measuring happens in the browser (measure.ts); everything here is pure and tested. */

export interface Measure {
	ch: string;
	/** The font has no shape for it, so it would show as an empty box or nothing. */
	missing: boolean;
	/** Width compared with a normal monospace letter (1 = fits one cell). */
	width: number;
	/** Known to draw at different widths on different computers or fonts. */
	ambiguous: boolean;
	/** Draws in its own colors (emoji), so your palette can't color it. */
	color: boolean;
	/** Share of the cell that is inked, 0..1. Used to sort light to dark. */
	ink: number;
	/** Part of the shape spills into the next cell. */
	spill: boolean;
}
export type Verdict = "good" | "ok" | "poor";
export interface CharReport extends Measure { score: number; verdict: Verdict; problems: string[]; fix: string; use: string | null }
export interface SetReport {
	chars: CharReport[];
	score: number;
	verdict: Verdict;
	/** Lightest-first ramp to draw with, after fixes. Always starts with a space. */
	ramp: string[];
	/** Widen cells by this much (1 = normal) so wide characters don't stretch the picture. */
	cellScale: number;
	warnings: string[];
	needHelp: number;
}
export interface FixOptions { substitute: boolean; resize: boolean; keepExact: boolean }
export const defaultFix = (): FixOptions => ({ substitute: true, resize: true, keepExact: false });

export const verdictOf = (score: number): Verdict => (score >= 80 ? "good" : score >= 55 ? "ok" : "poor");

/** Look-alikes that almost every font has. */
export const LOOKALIKE: Record<string, string> = {
	"ꙮ": "◉", "🬀": "▘", "🬋": "▬", "🜁": "△", "🜂": "△", "🜃": "▽", "🜄": "▽", "⸎": "§", "⯃": "●", "🞉": "◉",
	"ᛝ": "◇", "ᛜ": "◇", "ᚸ": "ᚷ", "ⵣ": "Ж", "☸": "✲", "✝": "†", "☪": "☾", "✡": "✶", "☦": "‡", "☥": "♀", "ॐ": "§", "☯": "◑", "🜍": "△", "🜔": "◇", "🜚": "○", "🝆": "◎", "♁": "⊕", "⛤": "★", "⛧": "☆", "🕉": "ॐ", "☬": "†",
	"🔥": "▲", "💀": "☠", "✨": "✦", "👁": "◉", "💜": "♥", "❤": "♥", "⭐": "★", "🌙": "☾", "⚡": "ϟ",
};
/** Safe characters used to stand in for broken ones, by how dark they are. */
const STAND_INS: { ch: string; ink: number }[] = [
	{ ch: ".", ink: 0.04 }, { ch: ":", ink: 0.08 }, { ch: "-", ink: 0.08 }, { ch: "=", ink: 0.14 }, { ch: "+", ink: 0.15 },
	{ ch: "*", ink: 0.18 }, { ch: "o", ink: 0.2 }, { ch: "#", ink: 0.32 }, { ch: "%", ink: 0.3 }, { ch: "@", ink: 0.4 },
	{ ch: "▒", ink: 0.5 }, { ch: "▓", ink: 0.75 }, { ch: "█", ink: 1 },
];

export function scoreChar(m: Measure): CharReport {
	const problems: string[] = [];
	let score = 100;
	if (m.ch === " ") return { ...m, score: 100, verdict: "good", problems, fix: "", use: " " };
	if (m.missing) { score = 0; problems.push("no font on this computer has it, so it shows as an empty box"); }
	else {
		if (m.width > 1.35) { score = Math.min(score, 35); problems.push(`about ${m.width.toFixed(1)}× as wide as the others`); }
		else if (m.width > 1.12 || m.width < 0.55) { score = Math.min(score, 62); problems.push(m.width < 0.55 ? "very narrow, leaves gaps" : "a bit wider than the others"); }
		if (m.ambiguous) { score = Math.min(score, 70); problems.push("may draw wider on another computer"); }
		if (m.color) { score = Math.min(score, 55); problems.push("draws in its own colors, so your palette can't color it"); }
		if (m.spill) { score = Math.min(score, 65); problems.push("spills into the next cell"); }
		if (m.ink < 0.005) { score = Math.min(score, 40); problems.push("draws almost nothing"); }
	}
	return { ...m, score, verdict: verdictOf(score), problems, fix: "", use: m.ch };
}

function standIn(ink: number, avoid: Set<string>): string {
	let best = STAND_INS[0];
	for (const s of STAND_INS) if (!avoid.has(s.ch) && Math.abs(s.ink - ink) < Math.abs(best.ink - ink)) best = s;
	return best.ch;
}

export function analyzeSet(measures: Measure[], fix: FixOptions = defaultFix()): SetReport {
	const chars = measures.map(scoreChar);
	const present = new Set(measures.map((m) => m.ch));
	const warnings: string[] = [];
	let cellScale = 1;

	for (const c of chars) {
		if (c.ch === " " || fix.keepExact) continue;
		if (c.missing || c.ink < 0.005) {
			if (fix.substitute) {
				c.use = LOOKALIKE[c.ch] && !present.has(LOOKALIKE[c.ch]) ? LOOKALIKE[c.ch] : standIn(0.25, present);
				present.add(c.use);
				c.fix = `swapped for ${c.use}`;
				warnings.push(`${c.ch} ${c.problems[0]}; I'm using ${c.use} instead.`);
			} else { c.use = null; c.fix = "left out"; warnings.push(`${c.ch} ${c.problems[0]}, so I left it out.`); }
			continue;
		}
		if (c.width > 1.35 || c.color) {
			if (fix.substitute && LOOKALIKE[c.ch]) {
				c.use = LOOKALIKE[c.ch];
				c.fix = `swapped for ${c.use}`;
				warnings.push(`${c.ch} ${c.problems[0]}; I'm using ${c.use} so the picture keeps its shape.`);
			} else if (fix.resize && c.width > 1.12) {
				cellScale = Math.max(cellScale, Math.min(2.5, c.width));
				c.fix = "grid widened to fit";
			}
		} else if (c.width > 1.12 && fix.resize) {
			cellScale = Math.max(cellScale, c.width);
			c.fix = "cells widened to fit";
		}
	}
	if (cellScale > 1) {
		const wide = chars.filter((c) => c.fix.startsWith("grid widened") || c.fix.startsWith("cells widened")).map((c) => c.ch).join(" ");
		warnings.push(`${wide} ${cellScale > 1.35 ? "is about twice as wide" : "is a little wide"}, so I made the grid ${Math.round(100 / cellScale)}% as many columns. The picture stays the right shape.`);
	}
	if (fix.keepExact) {
		const bad = chars.filter((c) => c.verdict === "poor").map((c) => c.ch);
		if (bad.length) warnings.push(`Keeping exactly what you typed. ${bad.join(" ")} will probably look broken.`);
	}

	// Ramp: usable characters sorted light to dark; near-identical darkness adds no shading.
	const usable = chars.filter((c) => c.use && c.use !== " ");
	const sorted = [...usable].sort((a, b) => a.ink - b.ink);
	const ramp: string[] = [" "];
	let lastInk = -1;
	for (const c of sorted) {
		if (!fix.keepExact && lastInk >= 0 && Math.abs(c.ink - lastInk) < 0.004 && c.use !== c.ch) continue;
		if (!ramp.includes(c.use!)) ramp.push(c.use!);
		lastInk = c.ink;
	}

	const real = chars.filter((c) => c.ch !== " ");
	let score = real.length ? real.reduce((s, c) => s + c.score, 0) / real.length : 0;
	const inks = usable.map((c) => c.ink);
	const spread = inks.length ? Math.max(...inks) - Math.min(...inks) : 0;
	if (ramp.length < 3) { score = Math.min(score, 40); warnings.push("Fewer than 2 usable characters, so the picture can't show any shading. Add a few more."); }
	else if (spread < 0.06) { score -= 15; warnings.push("All the characters are about as dark as each other, so the shading will be flat. Mix in a light one (like . or ·) and a dark one (like █)."); }
	score = Math.max(0, Math.round(score));
	return { chars, score, verdict: verdictOf(score), ramp, cellScale, warnings, needHelp: real.filter((c) => c.verdict !== "good").length };
}

/** Ranges that some fonts draw one cell wide and others two (Unicode "ambiguous" plus emoji-able symbols). */
export function isAmbiguous(ch: string): boolean {
	const cp = ch.codePointAt(0)!;
	if (/\p{Emoji_Presentation}/u.test(ch)) return true;
	return (cp >= 0x2600 && cp <= 0x27bf) || (cp >= 0x2b00 && cp <= 0x2bff) || (cp >= 0x1f300 && cp <= 0x1faff) || (cp >= 0x3000 && cp <= 0x9fff) || (cp >= 0xac00 && cp <= 0xd7af) || (cp >= 0xff01 && cp <= 0xff60);
}
