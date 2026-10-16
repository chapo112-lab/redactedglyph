/** Card Maker presets for Unsaid prompt cards. Names are the one-click looks. */

export const UNSAID = {
	brand: "UNSAID",
	link: "unsaid.fyi/el_chapo_GB",
	handle: "@el_chapo_GB",
} as const;

export const PRESETS = [
	{ id: "color-peel", label: "Color Peel", lead: true, blurb: "Angled RGB peels with wavy edges." },
	{ id: "radial-static", label: "Radial Static", lead: false, blurb: "Static bursting outward from the center." },
	{ id: "prism-hearts", label: "Prism Hearts", lead: false, blurb: "Heart-shaped prisms splitting the color." },
	{ id: "pixel-melt", label: "Pixel Melt", lead: false, blurb: "The lower half drips in chunky pixels." },
	{ id: "vhs-tracking", label: "VHS Tracking", lead: false, blurb: "Tracking bars, chroma bleed, a rolling tape." },
	{ id: "peel-up-left", label: "Peel Up-Left", lead: false, blurb: "One curl lifting toward the upper left." },
	{ id: "scanline-flicker", label: "Scanline Flicker", lead: false, blurb: "CRT scanlines and a flickering sweep." },
	{ id: "datamosh-smear", label: "Datamosh Smear", lead: false, blurb: "Macroblocks smeared like a broken video." },
	{ id: "neon-outline", label: "Neon Outline", lead: false, blurb: "Magenta tube outline with a cyan inner glow, on black." },
	{ id: "holographic-ghost", label: "HOLOGRAPHIC GHOST", lead: false, key: true, blurb: "Offset ghost echoes and a drifting iridescent shift. Other looks can sit inside the ghosts." },
] as const;

export type PresetId = (typeof PRESETS)[number]["id"];
export type InnerId = Exclude<PresetId, "holographic-ghost"> | "none";

export const SCENES = [
	{ id: "dusk", label: "Dusk" },
	{ id: "void", label: "Void" },
	{ id: "booth", label: "Booth" },
	{ id: "aurora", label: "Aurora" },
	{ id: "signal", label: "Signal" },
	{ id: "rain", label: "Rain" },
	{ id: "paper", label: "Paper" },
	{ id: "static", label: "Static" },
] as const;
export type SceneId = (typeof SCENES)[number]["id"];

export const CARD_SIZES = [
	{ id: "portrait", width: 1080, height: 1350, file: "1080x1350.png" },
	{ id: "square", width: 1080, height: 1080, file: "1080x1080.png" },
] as const;
export type CardSizeId = (typeof CARD_SIZES)[number]["id"];

/** Loop length is kept inside 2–4 seconds. 12 fps is enough for these looks and keeps GIFs reasonable. */
export const CARD_FPS = 12;
export const CARD_SECONDS = 3;

export const FONT_SERIF = '"Noto Serif", Georgia, "Times New Roman", serif';
export const FONT_SANS = 'Inter, "Noto Sans", "Helvetica Neue", Arial, sans-serif';

export interface CardInput {
	id?: string;
	text?: string;
	subtitle?: string;
	handle?: string;
	preset?: string;
	inner?: string;
	scene?: string;
	notes?: string;
	seconds?: number;
	background?: string;
	logo?: string;
}

export interface ResolvedCard {
	id: string;
	text: string;
	subtitle: string;
	handle: string;
	preset: PresetId;
	inner: InnerId;
	scene: SceneId;
	notes: string;
	seconds: number;
	background?: string;
	logo?: string;
}

const slug = (s: string) => s.trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/-+/g, "-");

export function resolvePreset(name: string | undefined): PresetId | null {
	if (!name) return null;
	const key = slug(name);
	const hit = PRESETS.find((p) => p.id === key || slug(p.label) === key);
	return hit?.id ?? null;
}

export function resolveInner(name: string | undefined): InnerId {
	if (!name || slug(name) === "none" || slug(name) === "off") return "none";
	const id = resolvePreset(name);
	if (!id || id === "holographic-ghost") return "none";
	return id;
}

export function resolveScene(name: string | undefined): SceneId {
	if (!name) return "dusk";
	const key = slug(name);
	const hit = SCENES.find((s) => s.id === key || slug(s.label) === key);
	return hit?.id ?? "dusk";
}

export function clampSeconds(n: number | undefined): number {
	const v = Number(n);
	if (!Number.isFinite(v)) return CARD_SECONDS;
	return Math.min(4, Math.max(2, Math.round(v)));
}

export const presetById = (id: PresetId) => PRESETS.find((p) => p.id === id) ?? PRESETS[0];

export function cardCopy(card: Pick<ResolvedCard, "handle">) {
	const handle = card.handle.trim() || UNSAID.handle;
	return { brand: UNSAID.brand, link: UNSAID.link, handle: handle.startsWith("@") ? handle : `@${handle}` };
}
