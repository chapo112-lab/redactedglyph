/** Card Maker presets for Unsaid prompt cards. Names are the one-click looks. */

import type { OverlaySetting } from "./overlays";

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
	{ id: "grey-static-ghost", label: "Grey Static Ghost", lead: false, blurb: "A grey echo trailing the picture, with fine static." },
	{ id: "mono-noir-glitch", label: "Mono Noir Glitch", lead: false, blurb: "High-contrast black and white, with sliced rows." },
	{ id: "soft-holo-foil", label: "Soft Holo Foil", lead: false, blurb: "A gentle iridescent foil wash. The picture stays put." },
	{ id: "neon-tube-edge", label: "Neon Tube Edge", lead: false, blurb: "Magenta and cyan tubes along the edges. The photo stays." },
	{ id: "thermal", label: "Thermal", lead: false, blurb: "Heat-map color, from violet through white." },
	{ id: "chrome-tear", label: "Chrome Tear", lead: false, blurb: "Silver tears and a moving metal highlight." },
	{ id: "none", label: "None", lead: false, blurb: "No look. Just the background, the text, and any overlays." },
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

/** Full GIF is the portrait card. Small is a share size, about 480 wide, aimed at under 2 MB. */
export const GIF_SHARE_MAX_BYTES = 2_000_000;
export const GIF_SIZES = {
	full: { width: 1080, height: 1350, file: "loop.gif" },
	small: { width: 480, height: 600, file: "loop-small.gif" },
} as const;
export type GifSizeId = "full" | "small" | "both";

export interface GifExportSize {
	id: "full" | "small";
	width: number;
	height: number;
	file: string;
	/** Small share exports are squeezed under GIF_SHARE_MAX_BYTES. */
	share: boolean;
}

function even(n: number) {
	return Math.max(2, Math.round(n / 2) * 2);
}

/** Which GIF files to write. `--scale` shrinks a draft; small never goes above 480 wide. */
export function gifExportSizes(size: GifSizeId = "full", scale = 1): GifExportSize[] {
	const s = Math.min(1, Math.max(0.2, Number.isFinite(scale) ? scale : 1));
	const fullW = even(GIF_SIZES.full.width * s);
	const fullH = even(GIF_SIZES.full.height * s);
	const smallW = even(Math.min(GIF_SIZES.small.width, fullW));
	const smallH = even(smallW * (GIF_SIZES.full.height / GIF_SIZES.full.width));
	const full: GifExportSize = { id: "full", width: fullW, height: fullH, file: GIF_SIZES.full.file, share: false };
	const small: GifExportSize = { id: "small", width: smallW, height: smallH, file: GIF_SIZES.small.file, share: true };
	if (size === "small") return [small];
	if (size === "both") {
		if (smallW === fullW && smallH === fullH) return [full];
		return [full, small];
	}
	return [full];
}

export function resolveGifSize(name: string | undefined): GifSizeId {
	const key = (name ?? "").trim().toLowerCase();
	if (key === "small" || key === "share") return "small";
	if (key === "both" || key === "all") return "both";
	return "full";
}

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
	lookAmount?: number;
	bgBrightness?: number;
	bgOpacity?: number;
	overlays?: unknown;
	gifSize?: string;
}

export interface ResolvedCard {
	id: string;
	text: string;
	subtitle: string;
	handle: string;
	/** Stamp the Unsaid link and default @el_chapo_GB handle. Omitted means true. */
	showLink?: boolean;
	/** Someone else's Unsaid link, printed instead of the default. */
	customLink?: string;
	preset: PresetId;
	inner: InnerId;
	scene: SceneId;
	notes: string;
	seconds: number;
	background?: string;
	logo?: string;
	/** 0 is no look, 1 is the full look. Omitted means 1. */
	lookAmount?: number;
	/** 1 keeps today's veil. Higher lets a dim photo show through. 0–2. */
	bgBrightness?: number;
	/** How much the background photo covers the scene. Omitted means 1. */
	bgOpacity?: number;
	overlays?: OverlaySetting[];
	/** Per-card GIF size. Omitted means the batch `--size` (full). */
	gifSize?: GifSizeId;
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

export function clampLook(n: number | undefined): number {
	const v = Number(n);
	if (!Number.isFinite(v)) return 1;
	return Math.min(1, Math.max(0, v));
}

export function clampBrightness(n: number | undefined): number {
	const v = Number(n);
	if (!Number.isFinite(v)) return 1;
	return Math.min(2, Math.max(0, v));
}

export function clampOpacity(n: number | undefined): number {
	const v = Number(n);
	if (!Number.isFinite(v)) return 1;
	return Math.min(1, Math.max(0, v));
}

export function cardLookAmount(card: { lookAmount?: number }): number {
	return clampLook(card.lookAmount);
}

export function cardBgBrightness(card: { bgBrightness?: number }): number {
	return clampBrightness(card.bgBrightness);
}

export function cardBgOpacity(card: { bgOpacity?: number }): number {
	return clampOpacity(card.bgOpacity);
}

export const presetById = (id: PresetId) => PRESETS.find((p) => p.id === id) ?? PRESETS[0];

export function cardCopy(card: Pick<ResolvedCard, "handle"> & { showLink?: boolean; customLink?: string }) {
	const show = card.showLink !== false;
	let handle = card.handle.trim() || (show ? UNSAID.handle : "");
	if (!show && handle.replace(/^@/, "").toLowerCase() === UNSAID.handle.slice(1).toLowerCase()) handle = "";
	return { brand: UNSAID.brand, link: card.customLink?.trim().replace(/^https?:\/\//, "").slice(0, 60) || (show ? UNSAID.link : ""), handle: !handle || handle.startsWith("@") ? handle : `@${handle}` };
}
