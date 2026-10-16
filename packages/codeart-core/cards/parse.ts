import { resolveOverlays } from "./overlays";
import {
	clampBrightness,
	clampLook,
	clampOpacity,
	clampSeconds,
	resolveGifSize,
	resolveInner,
	resolvePreset,
	resolveScene,
	type CardInput,
	type ResolvedCard,
} from "./presets";

export class CardParseError extends Error {}

function str(v: unknown): string {
	return v == null ? "" : String(v).trim();
}

function num(v: unknown): number | undefined {
	if (v == null || v === "") return undefined;
	const n = Number(v);
	return Number.isFinite(n) ? n : undefined;
}

/** Folder name for one request. Rejects anything that could leave the output directory. */
export function safeId(id: string): string {
	const clean = id.trim().replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
	if (!clean || clean === "." || clean === ".." || clean.includes("..")) {
		throw new CardParseError(`That id can't be used as a folder name: ${id}`);
	}
	return clean;
}

function fromRow(row: CardInput, index: number): ResolvedCard {
	const text = str(row.text);
	const preset = resolvePreset(str(row.preset));
	if (!text) throw new CardParseError(`Card ${index + 1} has no text.`);
	if (!preset) throw new CardParseError(`Card ${index + 1} (${text.slice(0, 32)}) has an unknown preset "${row.preset ?? ""}".`);
	const id = safeId(str(row.id) || `card-${index + 1}`);
	return {
		id,
		text: text.slice(0, 600),
		subtitle: str(row.subtitle).slice(0, 140),
		handle: str(row.handle).slice(0, 40),
		preset,
		inner: resolveInner(str(row.inner)),
		scene: resolveScene(str(row.scene)),
		notes: str(row.notes).slice(0, 2000),
		seconds: clampSeconds(row.seconds),
		background: str(row.background) || undefined,
		logo: str(row.logo) || undefined,
		lookAmount: clampLook(row.lookAmount),
		bgBrightness: clampBrightness(row.bgBrightness),
		bgOpacity: clampOpacity(row.bgOpacity),
		overlays: resolveOverlays(row.overlays),
		gifSize: str(row.gifSize) ? resolveGifSize(str(row.gifSize)) : undefined,
	};
}

function pick(raw: Record<string, unknown>): CardInput {
	const g = (...keys: string[]) => {
		for (const k of keys) if (raw[k] != null && String(raw[k]).trim() !== "") return raw[k];
		return undefined;
	};
	return {
		id: str(g("id")),
		text: str(g("text", "confession", "prompt")),
		subtitle: str(g("subtitle", "sub")),
		handle: str(g("handle")),
		preset: str(g("preset", "look")),
		inner: str(g("inner", "inside")),
		scene: str(g("scene")),
		notes: str(g("notes", "note")),
		seconds: num(g("seconds", "duration")),
		background: str(g("background", "image", "bg")),
		logo: str(g("logo")),
		lookAmount: num(g("lookAmount", "look_amount", "intensity")),
		bgBrightness: num(g("bgBrightness", "bg_brightness", "brightness")),
		bgOpacity: num(g("bgOpacity", "bg_opacity", "backgroundOpacity", "opacity")),
		overlays: raw.overlays ?? raw.overlay,
		gifSize: str(g("gifSize", "gif_size", "gif", "size")),
	};
}

/** A small CSV reader: commas, quotes, and "" escapes. The first row is the header. */
export function parseCsv(text: string): Record<string, string>[] {
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = "";
	let q = false;
	const s = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
	for (let i = 0; i < s.length; i++) {
		const c = s[i];
		if (q) {
			if (c === '"') {
				if (s[i + 1] === '"') { cell += '"'; i++; }
				else q = false;
			} else cell += c;
		} else if (c === '"') q = true;
		else if (c === ",") { row.push(cell); cell = ""; }
		else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
		else cell += c;
	}
	if (cell.length || row.length) { row.push(cell); rows.push(row); }
	const filled = rows.filter((r) => r.some((c) => c.trim() !== ""));
	if (!filled.length) return [];
	const header = filled[0].map((h) => h.trim().toLowerCase());
	return filled.slice(1).map((r) => {
		const o: Record<string, string> = {};
		header.forEach((h, i) => { if (h) o[h] = (r[i] ?? "").trim(); });
		return o;
	});
}

export function parseCards(text: string, kind?: "json" | "csv"): ResolvedCard[] {
	const body = text.replace(/^\uFEFF/, "").trim();
	if (!body) throw new CardParseError("The file is empty.");
	const useCsv = kind === "csv" || (kind !== "json" && !body.startsWith("{") && !body.startsWith("["));
	let rows: CardInput[];
	if (useCsv) rows = parseCsv(body).map((r) => pick(r));
	else {
		let data: unknown;
		try { data = JSON.parse(body); }
		catch { throw new CardParseError("That JSON didn't parse."); }
		let list: unknown[] | null = null;
		if (Array.isArray(data)) list = data;
		else if (data && typeof data === "object") {
			const obj = data as { requests?: unknown; cards?: unknown };
			if (Array.isArray(obj.requests)) list = obj.requests;
			else if (Array.isArray(obj.cards)) list = obj.cards;
		}
		if (!list) throw new CardParseError("JSON should be a list of cards, or { \"requests\": [ ... ] }.");
		rows = list.map((item) => pick((item ?? {}) as Record<string, unknown>));
	}
	if (!rows.length) throw new CardParseError("No cards in that file.");
	const cards = rows.map(fromRow);
	const seen = new Set<string>();
	for (const c of cards) {
		if (seen.has(c.id)) throw new CardParseError(`Two cards share the id "${c.id}".`);
		seen.add(c.id);
	}
	return cards;
}
