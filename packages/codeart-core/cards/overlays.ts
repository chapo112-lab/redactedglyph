/** Thin, stackable textures for Card Maker. Static and Paper stay; the rest are finer. */

export const OVERLAYS = [
	{ id: "static", label: "Static", short: "Static", def: 0.28, blurb: "Thin television snow." },
	{ id: "paper", label: "Paper", short: "Paper", def: 0.34, blurb: "Light paper fiber." },
	{ id: "scanlines", label: "Fine scanlines", short: "Scanlines", def: 0.5, blurb: "Hairline CRT lines." },
	{ id: "grain", label: "Film grain", short: "Grain", def: 0.4, blurb: "Fine photographic grain." },
	{ id: "dust", label: "Dust & scratches", short: "Dust", def: 0.46, blurb: "Specks and a few hairline scratches." },
	{ id: "leak", label: "Light leak", short: "Leak", def: 0.42, blurb: "A warm leak in the corner." },
	{ id: "halftone", label: "Halftone dots", short: "Halftone", def: 0.36, blurb: "Sparse print dots." },
	{ id: "tracking", label: "VHS tracking line", short: "Tracking", def: 0.62, blurb: "One thin tracking bar." },
	{ id: "grid", label: "Thin grid", short: "Grid", def: 0.4, blurb: "A faint technical grid." },
	{ id: "fringe", label: "Chromatic fringe", short: "Fringe", def: 0.45, blurb: "A thin red/cyan edge." },
	{ id: "vignette", label: "Soft vignette", short: "Vignette", def: 0.5, blurb: "Darkens the corners." },
] as const;

export type OverlayId = (typeof OVERLAYS)[number]["id"];
export interface OverlaySetting { id: OverlayId; amount: number }

const ALIAS: Record<string, OverlayId> = {
	static: "static",
	paper: "paper",
	scanlines: "scanlines",
	"fine-scanlines": "scanlines",
	grain: "grain",
	"film-grain": "grain",
	dust: "dust",
	"dust-scratches": "dust",
	"dust-and-scratches": "dust",
	scratches: "dust",
	leak: "leak",
	"light-leak": "leak",
	halftone: "halftone",
	"halftone-dots": "halftone",
	dots: "halftone",
	tracking: "tracking",
	"vhs-tracking": "tracking",
	"vhs-tracking-line": "tracking",
	"tracking-line": "tracking",
	grid: "grid",
	"thin-grid": "grid",
	fringe: "fringe",
	"chromatic-fringe": "fringe",
	"chromatic-edge": "fringe",
	"chromatic-edge-fringe": "fringe",
	vignette: "vignette",
	"soft-vignette": "vignette",
};

function slug(s: string): string {
	return s.trim().toLowerCase().replace(/&/g, " ").replace(/[\s_]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

export function overlayById(name: string | undefined): (typeof OVERLAYS)[number] | undefined {
	if (!name) return undefined;
	const key = slug(name);
	const id = ALIAS[key];
	if (id) return OVERLAYS.find((o) => o.id === id);
	return OVERLAYS.find((o) => o.id === key || slug(o.label) === key || slug(o.short) === key);
}

function clampAmount(n: number): number {
	if (!Number.isFinite(n)) return 0;
	return Math.min(1, Math.max(0, n));
}

function pushOverlay(out: OverlaySetting[], id: OverlayId, amount: number | undefined, fallback: number) {
	const value = clampAmount(amount == null ? fallback : amount);
	if (value <= 0.001) return;
	const prev = out.find((o) => o.id === id);
	if (prev) prev.amount = value;
	else out.push({ id, amount: value });
}

function fromToken(token: string, out: OverlaySetting[]) {
	const part = token.trim();
	if (!part) return;
	const bits = part.split(/[:=@]/);
	const spec = overlayById(bits[0]);
	if (!spec) return;
	const raw = bits.length > 1 ? Number(bits.slice(1).join("")) : undefined;
	pushOverlay(out, spec.id, raw != null && Number.isFinite(raw) ? raw : undefined, spec.def);
}

/** Accepts a list, a map of id → amount, or `scanlines:0.4, grain`. Unknown names are dropped. */
export function resolveOverlays(value: unknown): OverlaySetting[] {
	const out: OverlaySetting[] = [];
	if (value == null || value === "") return out;
	if (typeof value === "string") {
		for (const token of value.split(/[,;|]/)) fromToken(token, out);
		return out;
	}
	if (Array.isArray(value)) {
		for (const item of value) {
			if (typeof item === "string") fromToken(item, out);
			else if (item && typeof item === "object") {
				const row = item as { id?: unknown; name?: unknown; overlay?: unknown; amount?: unknown; intensity?: unknown; opacity?: unknown };
				const spec = overlayById(String(row.id ?? row.name ?? row.overlay ?? ""));
				if (!spec) continue;
				const raw = row.amount ?? row.intensity ?? row.opacity;
				pushOverlay(out, spec.id, raw == null || raw === "" ? undefined : Number(raw), spec.def);
			}
		}
		return out;
	}
	if (typeof value === "object") {
		for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
			const spec = overlayById(key);
			if (!spec) continue;
			if (raw === true || raw === "") pushOverlay(out, spec.id, undefined, spec.def);
			else if (typeof raw === "number" || typeof raw === "string") pushOverlay(out, spec.id, Number(raw), spec.def);
		}
	}
	return out;
}

function hash(x: number, y: number, s: number): number {
	let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s * 17) | 0, 1440662683);
	n = (n ^ (n >>> 13)) >>> 0;
	n = Math.imul(n, 1274126177);
	return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function clamp255(n: number): number {
	return n < 0 ? 0 : n > 255 ? 255 : n;
}

function smooth(t: number): number {
	const x = Math.max(0, Math.min(1, t));
	return x * x * (3 - 2 * x);
}

/**
 * Paint the active overlays in catalog order (texture, then lines, then color, then vignette).
 * Returns `src` unchanged when nothing is on.
 */
export function applyOverlays(
	src: Uint8ClampedArray,
	w: number,
	h: number,
	t: number,
	overlays: readonly OverlaySetting[],
): Uint8ClampedArray {
	const amount = new Map<OverlayId, number>();
	for (const o of overlays) if (o.amount > 0.001) amount.set(o.id, o.amount);
	if (!amount.size) return src;

	const out = new Uint8ClampedArray(src);
	const u = Math.max(0.35, w / 1080);
	const f = Math.round((((t % 1) + 1) % 1) * 12);
	const stat = amount.get("static") ?? 0;
	const paper = amount.get("paper") ?? 0;
	const scan = amount.get("scanlines") ?? 0;
	const grain = amount.get("grain") ?? 0;
	const dust = amount.get("dust") ?? 0;
	const leak = amount.get("leak") ?? 0;
	const half = amount.get("halftone") ?? 0;
	const track = amount.get("tracking") ?? 0;
	const grid = amount.get("grid") ?? 0;
	const vig = amount.get("vignette") ?? 0;
	const scanPeriod = Math.max(2, Math.round(3 * u));
	const dot = Math.max(4, Math.round(7 * u));
	const cell = Math.max(18, Math.round(32 * u));
	const trackY = ((((t % 1) + 1) % 1) * 0.85 + 0.08) * h;
	const trackHalf = Math.max(1, 1.6 * u);
	const leakX = w * (0.08 + 0.05 * Math.sin(t * Math.PI * 2));
	const leakY = h * (0.1 + 0.04 * Math.cos(t * Math.PI * 2));
	const dustFrame = f >> 1;

	for (let y = 0; y < h; y++) {
		const scanOn = scan > 0 && y % scanPeriod === 0;
		const gridY = grid > 0 && y % cell === 0;
		const trackD = track > 0 ? Math.abs(y - trackY) : 99;
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			let R = out[i];
			let G = out[i + 1];
			let B = out[i + 2];

			if (stat > 0) {
				const n = hash(x >> 1, y >> 1, f);
				const m = 0.22 * stat;
				const v = n * 255;
				R = R * (1 - m) + v * m;
				G = G * (1 - m) + v * m;
				B = B * (1 - m) + v * (0.9 + 0.1 * n) * m;
			}
			if (paper > 0) {
				const fiber = Math.sin(x * 0.17 + y * 0.03) * Math.sin(y * 0.23 + 1.7);
				const m = fiber * 16 * paper;
				R += m + 10 * paper;
				G += m + 6 * paper;
				B += m * 0.45 + 2 * paper;
			}
			if (grain > 0) {
				const n = (hash(x, y, f) - 0.5) * 36 * grain;
				R += n;
				G += n;
				B += n;
			}
			if (dust > 0 && hash(x, y, 3) > 1 - 0.0035 * dust) {
				const v = 170 + hash(y, x, dustFrame) * 85;
				const m = 0.75 * dust;
				R = R * (1 - m) + v * m;
				G = G * (1 - m) + v * m;
				B = B * (1 - m) + v * m;
			} else if (dust > 0 && hash(x, 8, 2) > 0.996 && hash(x, y >> 2, dustFrame) > 0.35) {
				const v = hash(x, 4, 1) > 0.5 ? 210 : 30;
				const m = 0.45 * dust;
				R = R * (1 - m) + v * m;
				G = G * (1 - m) + v * m;
				B = B * (1 - m) + v * m;
			}
			if (scanOn) {
				const k = 1 - 0.42 * scan;
				R *= k;
				G *= k;
				B *= k;
			}
			if (half > 0) {
				const cx = (x % dot) - dot / 2;
				const cy = (y % dot) - dot / 2;
				const rad = dot * 0.16;
				if (cx * cx + cy * cy < rad * rad) {
					const m = 0.4 * half;
					R *= 1 - m;
					G *= 1 - m;
					B *= 1 - m;
				}
			}
			if (grid > 0 && (gridY || x % cell === 0)) {
				const m = 0.26 * grid;
				R = R * (1 - m) + 198 * m;
				G = G * (1 - m) + 214 * m;
				B = B * (1 - m) + 236 * m;
			}
			if (track > 0 && trackD < trackHalf * 3.2) {
				if (trackD < trackHalf) {
					const m = (1 - trackD / trackHalf) * track;
					R = R * (1 - m) + 236 * m;
					G = G * (1 - m) + 236 * m;
					B = B * (1 - m) + 244 * m;
				} else {
					const m = 0.4 * track * (1 - (trackD - trackHalf) / (trackHalf * 2.2));
					R *= 1 - m;
					G *= 1 - m;
					B *= 1 - m;
				}
			}
			if (leak > 0) {
				const dx = (x - leakX) / w;
				const dy = (y - leakY) / h;
				const k = Math.exp(-(dx * dx + dy * dy) * 16) * leak;
				R += 230 * k * 0.55;
				G += 120 * k * 0.32;
				B += 70 * k * 0.12;
			}
			if (vig > 0) {
				const nx = (x / w - 0.5) * 1.2;
				const ny = (y / h - 0.5) * 1.15;
				const k = smooth((nx * nx + ny * ny - 0.22) / 0.7) * 0.68 * vig;
				R *= 1 - k;
				G *= 1 - k;
				B *= 1 - k;
			}
			out[i] = clamp255(R);
			out[i + 1] = clamp255(G);
			out[i + 2] = clamp255(B);
		}
	}

	const fringe = amount.get("fringe") ?? 0;
	if (fringe > 0.001) {
		const copy = out.slice();
		const shift = Math.max(1, Math.round(u));
		const amt = fringe * 0.72;
		for (let y = 1; y < h - 1; y++) {
			for (let x = shift; x < w - shift; x++) {
				const i = (y * w + x) * 4;
				const l = copy[i] * 0.3 + copy[i + 1] * 0.5 + copy[i + 2] * 0.2;
				const left = i - shift * 4;
				const ll = copy[left] * 0.3 + copy[left + 1] * 0.5 + copy[left + 2] * 0.2;
				const edge = Math.min(1, Math.abs(l - ll) / 36) * amt;
				if (edge < 0.05) continue;
				const right = i + shift * 4;
				out[i] = clamp255(copy[i] * (1 - edge) + copy[left] * edge);
				out[i + 2] = clamp255(copy[i + 2] * (1 - edge) + copy[right + 2] * edge);
			}
		}
	}
	return out;
}
