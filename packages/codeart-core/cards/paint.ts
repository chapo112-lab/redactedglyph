/** Draw one frame of an Unsaid card. The type is painted again after the effect so it stays readable. */

import { applyPreset, foilTint, ghostFinish, ghostLayers, neonPixels } from "./effects";
import { cardMetrics, fitConfession } from "./layout";
import { applyOverlays } from "./overlays";
import { cardBgBrightness, cardBgOpacity, cardCopy, cardLookAmount, FONT_SANS, FONT_SERIF, type ResolvedCard } from "./presets";

export interface Bitmap { width: number; height: number }
export interface CardAssets { background?: Bitmap | null; logo?: Bitmap | null }
export interface CardCanvas {
	width: number;
	height: number;
	getContext(kind: "2d"): CanvasRenderingContext2D;
}
export type MakeCanvas = (width: number, height: number) => CardCanvas;

type TypeStyle = "ink" | "ghost" | "neon" | "mask";

function putPixels(ctx: CanvasRenderingContext2D, data: Uint8ClampedArray, w: number, h: number) {
	const img = ctx.createImageData(w, h);
	img.data.set(data);
	ctx.putImageData(img, 0, 0);
}

function asImage(src: Bitmap): CanvasImageSource {
	return src as unknown as CanvasImageSource;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
	const radius = Math.max(0, Math.min(r, w / 2, h / 2));
	ctx.beginPath();
	ctx.moveTo(x + radius, y);
	ctx.arcTo(x + w, y, x + w, y + h, radius);
	ctx.arcTo(x + w, y + h, x, y + h, radius);
	ctx.arcTo(x, y + h, x, y, radius);
	ctx.arcTo(x, y, x + w, y, radius);
	ctx.closePath();
}

function drawCover(ctx: CanvasRenderingContext2D, img: Bitmap, w: number, h: number) {
	const ir = img.width / Math.max(1, img.height);
	const r = w / h;
	let dw = w, dh = h, dx = 0, dy = 0;
	if (ir > r) { dh = h; dw = h * ir; dx = (w - dw) / 2; }
	else { dw = w; dh = w / ir; dy = (h - dh) / 2; }
	ctx.drawImage(asImage(img), dx, dy, dw, dh);
}

function paintScene(ctx: CanvasRenderingContext2D, card: ResolvedCard, w: number, h: number) {
	const g = ctx.createLinearGradient(0, 0, 0, h);
	const scenes: Record<string, [string, string, string]> = {
		dusk: ["#1a0a22", "#3a1450", "#10182e"],
		void: ["#07080d", "#10131c", "#05060a"],
		booth: ["#2a0c12", "#4a1020", "#14060c"],
		aurora: ["#04140f", "#0c2a28", "#140818"],
		signal: ["#070b14", "#101828", "#080c14"],
		rain: ["#0a121c", "#142433", "#070d14"],
		paper: ["#1a1612", "#2a241c", "#100e0c"],
		static: ["#12141a", "#1c1e28", "#0c0e12"],
	};
	const [a, b, c] = scenes[card.scene] ?? scenes.dusk;
	g.addColorStop(0, a);
	g.addColorStop(0.55, b);
	g.addColorStop(1, c);
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, w, h);

	const orbs: [number, number, string][] =
		card.scene === "booth" ? [[0.2, 0.3, "rgba(180,40,60,0.45)"], [0.8, 0.7, "rgba(90,10,20,0.5)"]]
		: card.scene === "aurora" ? [[0.3, 0.35, "rgba(40,220,160,0.35)"], [0.7, 0.55, "rgba(120,80,255,0.38)"]]
		: card.scene === "paper" ? [[0.5, 0.4, "rgba(255,220,170,0.16)"]]
		: card.scene === "void" ? [[0.5, 0.42, "rgba(80,100,180,0.16)"]]
		: [[0.22, 0.28, "rgba(255,80,140,0.38)"], [0.78, 0.62, "rgba(40,120,255,0.32)"], [0.5, 0.85, "rgba(255,170,60,0.18)"]];
	for (const [ox, oy, color] of orbs) {
		const rad = Math.min(w, h) * 0.42;
		const rg = ctx.createRadialGradient(ox * w, oy * h, 10, ox * w, oy * h, rad);
		rg.addColorStop(0, color);
		rg.addColorStop(1, "rgba(0,0,0,0)");
		ctx.fillStyle = rg;
		ctx.fillRect(0, 0, w, h);
	}
	if (card.scene === "signal" || card.scene === "static" || card.scene === "rain") {
		ctx.save();
		ctx.globalAlpha = card.scene === "rain" ? 0.18 : 0.1;
		ctx.strokeStyle = "#d5e6ff";
		ctx.lineWidth = Math.max(1, w / 540);
		const gap = card.scene === "rain" ? 14 : 22;
		for (let y = 0; y < h; y += gap) {
			ctx.beginPath();
			ctx.moveTo(0, y);
			ctx.lineTo(w, card.scene === "signal" ? y : y + 8);
			ctx.stroke();
		}
		ctx.restore();
	}
	const vig = ctx.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.2, w / 2, h * 0.5, Math.max(w, h) * 0.72);
	vig.addColorStop(0, "rgba(0,0,0,0)");
	vig.addColorStop(1, "rgba(0,0,0,0.55)");
	ctx.fillStyle = vig;
	ctx.fillRect(0, 0, w, h);
}

function paintSubject(ctx: CanvasRenderingContext2D, w: number, h: number) {
	const cx = w * 0.5;
	const cy = h * 0.4;
	ctx.save();
	ctx.fillStyle = "rgba(255,255,255,0.09)";
	ctx.beginPath();
	ctx.ellipse(cx, cy - h * 0.02, w * 0.105, h * 0.078, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(cx, cy + h * 0.13, w * 0.28, h * 0.15, 0, Math.PI, 0);
	ctx.fill();
	const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.34);
	glow.addColorStop(0, "rgba(255,255,255,0.08)");
	glow.addColorStop(1, "rgba(255,255,255,0)");
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, w, h);
	ctx.restore();
}

interface Block {
	fontPx: number;
	lines: string[];
	lineHeight: number;
	top: number;
	subPx: number;
	subY: number;
}

function measure(ctx: CanvasRenderingContext2D): (s: string, px: number) => number {
	return (s, px) => {
		ctx.font = `600 ${px}px ${FONT_SERIF}`;
		return ctx.measureText(s).width;
	};
}

function blockFor(ctx: CanvasRenderingContext2D, card: ResolvedCard, w: number, h: number): Block {
	const m = cardMetrics(w, h);
	const fit = fitConfession(card.text, m.textWidth, m.textMaxHeight, measure(ctx));
	const blockH = fit.lines.length * fit.lineHeight;
	const top = m.centerY - blockH / 2;
	const subPx = Math.max(16, Math.round(fit.fontPx * 0.38));
	return { ...fit, top, subPx, subY: top + blockH + subPx * 0.9 };
}

function paintPlate(ctx: CanvasRenderingContext2D, card: ResolvedCard, w: number, h: number) {
	const b = blockFor(ctx, card, w, h);
	const m = cardMetrics(w, h);
	const extra = card.subtitle ? b.subPx * 2.2 : b.fontPx * 0.4;
	const x = m.pad * 0.55;
	const y = b.top - b.fontPx * 0.55;
	const pw = w - x * 2;
	const ph = b.subY - y + extra;
	ctx.save();
	ctx.fillStyle = "rgba(6,7,12,0.46)";
	roundRect(ctx, x, y, pw, ph, 28);
	ctx.fill();
	ctx.restore();
}

function paintMonogram(ctx: CanvasRenderingContext2D, w: number, h: number, style: TypeStyle) {
	const m = cardMetrics(w, h);
	const box = m.logo;
	const x = w - m.pad - box;
	const y = m.pad * 0.55;
	ctx.save();
	ctx.beginPath();
	ctx.arc(x + box / 2, y + box / 2, box / 2, 0, Math.PI * 2);
	if (style === "neon") {
		ctx.strokeStyle = "#ff2bd6";
		ctx.lineWidth = Math.max(2, box * 0.06);
		ctx.shadowColor = "#ff2bd6";
		ctx.shadowBlur = box * 0.25;
		ctx.stroke();
		ctx.shadowBlur = 0;
		ctx.strokeStyle = "#5ef6ff";
		ctx.lineWidth = Math.max(1, box * 0.025);
		ctx.stroke();
		ctx.fillStyle = "#5ef6ff";
	} else if (style === "mask") {
		ctx.fillStyle = "#fff";
		ctx.fill();
		ctx.fillStyle = "#fff";
	} else {
		ctx.strokeStyle = style === "ghost" ? "rgba(220,245,255,0.7)" : "rgba(255,255,255,0.55)";
		ctx.lineWidth = Math.max(1.5, box * 0.035);
		ctx.stroke();
		ctx.fillStyle = style === "ghost" ? "#f4fbff" : "#f6f1e8";
	}
	ctx.font = `600 ${Math.round(box * 0.48)}px ${FONT_SANS}`;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillText("U", x + box / 2, y + box / 2 + 1);
	ctx.restore();
}

function paintLogo(ctx: CanvasRenderingContext2D, logo: Bitmap, w: number, h: number) {
	const m = cardMetrics(w, h);
	const box = m.logo;
	const x = w - m.pad - box;
	const y = m.pad * 0.45;
	const s = Math.min(box / logo.width, box / logo.height);
	const dw = logo.width * s;
	const dh = logo.height * s;
	ctx.save();
	ctx.fillStyle = "rgba(0,0,0,0.35)";
	roundRect(ctx, x - 6, y - 6, box + 12, box + 12, 16);
	ctx.fill();
	ctx.drawImage(asImage(logo), x + (box - dw) / 2, y + (box - dh) / 2, dw, dh);
	ctx.restore();
}

function paintType(ctx: CanvasRenderingContext2D, card: ResolvedCard, style: TypeStyle, alpha = 1) {
	const w = ctx.canvas.width;
	const h = ctx.canvas.height;
	const m = cardMetrics(w, h);
	const b = blockFor(ctx, card, w, h);
	const copy = cardCopy(card);
	ctx.save();
	ctx.globalAlpha = style === "mask" ? 1 : alpha;
	ctx.textBaseline = "middle";

	const fillLine = (text: string, x: number, y: number, px: number, font: string, weight = 600) => {
		ctx.font = `${weight} ${px}px ${font}`;
		if (style === "mask") {
			ctx.lineWidth = px * 0.18;
			ctx.strokeStyle = "#fff";
			ctx.fillStyle = "#fff";
			ctx.strokeText(text, x, y);
			ctx.fillText(text, x, y);
			return;
		}
		if (style === "neon") {
			ctx.lineJoin = "round";
			ctx.miterLimit = 2;
			ctx.shadowColor = "#ff2bd6";
			ctx.shadowBlur = px * 0.28;
			ctx.lineWidth = Math.max(2, px * 0.075);
			ctx.strokeStyle = "#ff2bd6";
			ctx.strokeText(text, x, y);
			ctx.shadowBlur = 0;
			ctx.lineWidth = Math.max(1, px * 0.028);
			ctx.strokeStyle = "#5ef6ff";
			ctx.strokeText(text, x, y);
			ctx.lineWidth = Math.max(1, px * 0.012);
			ctx.strokeStyle = "#140812";
			ctx.strokeText(text, x, y);
			return;
		}
		if (style === "ghost") {
			ctx.fillStyle = "rgba(255,70,190,0.35)";
			ctx.fillText(text, x + px * 0.045, y);
			ctx.fillStyle = "rgba(90,240,255,0.4)";
			ctx.fillText(text, x - px * 0.04, y + 1);
			ctx.fillStyle = "#f7f4ff";
			ctx.shadowColor = "rgba(160,230,255,0.45)";
			ctx.shadowBlur = px * 0.12;
			ctx.fillText(text, x, y);
			ctx.shadowBlur = 0;
			return;
		}
		ctx.fillStyle = "#f4f0e6";
		ctx.shadowColor = "rgba(0,0,0,0.65)";
		ctx.shadowBlur = px * 0.12;
		ctx.shadowOffsetY = px * 0.04;
		ctx.fillText(text, x, y);
		ctx.shadowBlur = 0;
		ctx.shadowOffsetY = 0;
	};

	ctx.textAlign = "center";
	b.lines.forEach((line, i) => fillLine(line, w / 2, b.top + b.lineHeight * (i + 0.5), b.fontPx, FONT_SERIF));
	if (card.subtitle && style !== "mask") {
		if (style === "ink") ctx.fillStyle = "rgba(244,240,230,0.78)";
		fillLine(card.subtitle, w / 2, b.subY, b.subPx, FONT_SERIF, 400);
	}

	const brandPx = Math.max(14, Math.round(w * 0.026));
	ctx.textAlign = "left";
	ctx.letterSpacing = `${Math.round(brandPx * 0.28)}px`;
	fillLine(copy.brand, m.pad, m.brandY, brandPx, FONT_SANS);
	ctx.letterSpacing = "0px";

	const footPx = Math.max(13, Math.round(w * 0.02));
	ctx.textAlign = "left";
	fillLine(copy.handle, m.pad, m.footerY, footPx, FONT_SANS, 500);
	ctx.textAlign = "right";
	fillLine(copy.link, w - m.pad, m.footerY, footPx, FONT_SANS, 500);
	ctx.restore();
}

function paintLiftedPhoto(
	ctx: CanvasRenderingContext2D,
	img: Bitmap,
	w: number,
	h: number,
	brightness: number,
	opacity: number,
	make: MakeCanvas,
) {
	if (Math.abs(brightness - 1) < 0.001) {
		ctx.save();
		ctx.globalAlpha = opacity;
		drawCover(ctx, img, w, h);
		ctx.restore();
		return;
	}
	const layer = make(w, h);
	const lx = layer.getContext("2d");
	drawCover(lx, img, w, h);
	const image = lx.getImageData(0, 0, w, h);
	const d = image.data;
	for (let i = 0; i < d.length; i += 4) {
		d[i] = Math.min(255, d[i] * brightness);
		d[i + 1] = Math.min(255, d[i + 1] * brightness);
		d[i + 2] = Math.min(255, d[i + 2] * brightness);
	}
	lx.putImageData(image, 0, 0);
	ctx.save();
	ctx.globalAlpha = opacity;
	ctx.drawImage(layer as unknown as CanvasImageSource, 0, 0);
	ctx.restore();
}

function paintBase(ctx: CanvasRenderingContext2D, card: ResolvedCard, assets: CardAssets, withText: boolean, make: MakeCanvas) {
	const w = ctx.canvas.width;
	const h = ctx.canvas.height;
	ctx.clearRect(0, 0, w, h);
	if (assets.background) {
		const opacity = cardBgOpacity(card);
		const brightness = cardBgBrightness(card);
		const plain = opacity >= 0.999 && Math.abs(brightness - 1) < 0.001;
		if (!plain) paintScene(ctx, card, w, h);
		if (plain) drawCover(ctx, assets.background, w, h);
		else paintLiftedPhoto(ctx, assets.background, w, h, brightness, opacity, make);
		const veilK = (plain ? 1 : Math.max(0, Math.min(1.75, 2 - brightness))) * (plain ? 1 : opacity);
		if (veilK > 0.001) {
			ctx.fillStyle = `rgba(5,6,12,${Math.min(0.92, 0.5 * veilK)})`;
			ctx.fillRect(0, 0, w, h);
			const veil = ctx.createLinearGradient(0, 0, 0, h);
			veil.addColorStop(0, `rgba(5,6,12,${Math.min(0.95, 0.25 * veilK)})`);
			veil.addColorStop(0.45, `rgba(5,6,12,${Math.min(0.95, 0.45 * veilK)})`);
			veil.addColorStop(1, `rgba(5,6,12,${Math.min(0.95, 0.62 * veilK)})`);
			ctx.fillStyle = veil;
			ctx.fillRect(0, 0, w, h);
		}
	} else {
		paintScene(ctx, card, w, h);
		paintSubject(ctx, w, h);
	}
	if (withText) paintPlate(ctx, card, w, h);
	if (assets.logo) paintLogo(ctx, assets.logo, w, h);
	else if (withText) paintMonogram(ctx, w, h, "ink");
	if (withText) paintType(ctx, card, "ink", 1);
	ctx.save();
	ctx.strokeStyle = "rgba(255,255,255,0.18)";
	ctx.lineWidth = Math.max(1, w / 360);
	const inset = Math.round(w * 0.028);
	roundRect(ctx, inset, inset, w - inset * 2, h - inset * 2, 18);
	ctx.stroke();
	ctx.restore();
}

function textMask(make: MakeCanvas, card: ResolvedCard, w: number, h: number): Uint8Array {
	const c = make(w, h);
	const ctx = c.getContext("2d");
	ctx.fillStyle = "#000";
	ctx.fillRect(0, 0, w, h);
	paintType(ctx, card, "mask");
	const img = ctx.getImageData(0, 0, w, h).data;
	const mask = new Uint8Array(w * h);
	for (let p = 0, i = 0; p < w * h; p++, i += 4) mask[p] = img[i] > 32 ? 255 : 0;
	return mask;
}

function paintGhost(ctx: CanvasRenderingContext2D, base: CardCanvas, card: ResolvedCard, t: number, make: MakeCanvas) {
	const w = ctx.canvas.width;
	const h = ctx.canvas.height;
	const scale = w / 1080;
	ctx.fillStyle = "#07060d";
	ctx.fillRect(0, 0, w, h);
	ctx.save();
	ctx.filter = "blur(18px)";
	ctx.globalAlpha = 0.42;
	ctx.drawImage(base as unknown as CanvasImageSource, 0, 0);
	ctx.restore();

	for (const layer of ghostLayers(t, 5)) {
		const c = make(w, h);
		const lx = c.getContext("2d");
		lx.drawImage(base as unknown as CanvasImageSource, layer.ox * scale, layer.oy * scale);
		let pixels = lx.getImageData(0, 0, w, h);
		if (card.inner !== "none") {
			const fx = applyPreset(pixels.data, w, h, card.inner, (t + layer.hue * 0.2) % 1, null, 0.72);
			pixels = lx.createImageData(w, h);
			pixels.data.set(fx);
		}
		foilTint(pixels.data, w, h, layer.hue, t);
		lx.putImageData(pixels, 0, 0);
		ctx.save();
		ctx.globalCompositeOperation = "screen";
		ctx.globalAlpha = layer.alpha;
		ctx.drawImage(c as unknown as CanvasImageSource, 0, 0);
		ctx.restore();
	}

	ctx.save();
	ctx.globalAlpha = 0.58;
	ctx.drawImage(base as unknown as CanvasImageSource, Math.cos(t * Math.PI * 2) * 1.6 * scale, Math.sin(t * Math.PI * 2) * scale);
	ctx.restore();

	const shift = (t * 0.85) % 1;
	const sheen = ctx.createLinearGradient(0, h, w, 0);
	const stops: [number, string][] = [
		[0, "rgba(255,255,255,0)"],
		[Math.max(0, shift - 0.16), "rgba(255,255,255,0)"],
		[shift, "rgba(230,255,255,0.18)"],
		[Math.min(1, shift + 0.16), "rgba(255,255,255,0)"],
		[1, "rgba(255,255,255,0)"],
	];
	let last = -1;
	for (const [pos, color] of stops) {
		if (pos <= last) continue;
		sheen.addColorStop(pos, color);
		last = pos;
	}
	ctx.fillStyle = sheen;
	ctx.fillRect(0, 0, w, h);

	const frame = ctx.getImageData(0, 0, w, h);
	ghostFinish(frame.data, w, h, t);
	ctx.putImageData(frame, 0, 0);
	paintType(ctx, card, "ghost", 0.94);
	if (!card.logo) paintMonogram(ctx, w, h, "ghost");
}

function mixPixels(base: Uint8ClampedArray, fx: Uint8ClampedArray, amount: number): Uint8ClampedArray {
	if (amount >= 0.999) return fx;
	if (amount <= 0.001) return base;
	const out = new Uint8ClampedArray(base.length);
	for (let i = 0; i < base.length; i += 4) {
		out[i] = base[i] + (fx[i] - base[i]) * amount;
		out[i + 1] = base[i + 1] + (fx[i + 1] - base[i + 1]) * amount;
		out[i + 2] = base[i + 2] + (fx[i + 2] - base[i + 2]) * amount;
		out[i + 3] = 255;
	}
	return out;
}

/** Draw the words back on top of an overlay so a thin texture can't eat them. */
function restoreType(ctx: CanvasRenderingContext2D, card: ResolvedCard, assets: CardAssets, look: number) {
	const w = ctx.canvas.width;
	const h = ctx.canvas.height;
	const neon = card.preset === "neon-outline" && look > 0.001;
	const ghost = card.preset === "holographic-ghost" && look > 0.001;
	if (neon) {
		paintType(ctx, card, "neon");
		if (!assets.logo) paintMonogram(ctx, w, h, "neon");
		return;
	}
	if (ghost) {
		paintType(ctx, card, "ghost", 0.94);
		if (!assets.logo) paintMonogram(ctx, w, h, "ghost");
		return;
	}
	if (card.preset !== "none" && look > 0.001) {
		paintType(ctx, card, "ink", 0.8);
		return;
	}
	paintType(ctx, card, "ink", 1);
	if (!assets.logo) paintMonogram(ctx, w, h, "ink");
}

function layOverlays(ctx: CanvasRenderingContext2D, card: ResolvedCard, assets: CardAssets, t: number, look: number) {
	const list = (card.overlays ?? []).filter((o) => o.amount > 0.001);
	if (!list.length) return;
	const w = ctx.canvas.width;
	const h = ctx.canvas.height;
	const frame = ctx.getImageData(0, 0, w, h);
	putPixels(ctx, applyOverlays(frame.data, w, h, t, list), w, h);
	restoreType(ctx, card, assets, look);
}

/** Paint one frame. `frame / frameCount` loops; a still uses a mid-loop moment. */
export function paintCard(
	canvas: CardCanvas,
	card: ResolvedCard,
	assets: CardAssets,
	frame: number,
	frameCount: number,
	make: MakeCanvas,
): void {
	const ctx = canvas.getContext("2d");
	const w = canvas.width;
	const h = canvas.height;
	const t = frameCount <= 1 ? 0.32 : frame / frameCount;
	const look = cardLookAmount(card);
	const base = make(w, h);
	const bctx = base.getContext("2d");
	const useNeon = card.preset === "neon-outline" && look > 0.001;
	paintBase(bctx, card, assets, !useNeon, make);

	if (card.preset === "none" || look <= 0.001) {
		ctx.drawImage(base as unknown as CanvasImageSource, 0, 0);
	} else if (useNeon) {
		const img = bctx.getImageData(0, 0, w, h);
		putPixels(ctx, neonPixels(img.data, w, h, 1), w, h);
		paintType(ctx, card, "neon");
		if (!assets.logo) paintMonogram(ctx, w, h, "neon");
		if (look < 0.999) {
			const neonFrame = ctx.getImageData(0, 0, w, h).data;
			const clean = make(w, h);
			paintBase(clean.getContext("2d"), card, assets, true, make);
			const cleanPx = clean.getContext("2d").getImageData(0, 0, w, h).data;
			putPixels(ctx, mixPixels(cleanPx, neonFrame, look), w, h);
		}
	} else if (card.preset === "holographic-ghost") {
		paintGhost(ctx, base, card, t, make);
		if (look < 0.999) {
			const ghost = ctx.getImageData(0, 0, w, h).data;
			const basePx = bctx.getImageData(0, 0, w, h).data;
			putPixels(ctx, mixPixels(basePx, ghost, look), w, h);
		}
	} else {
		const img = bctx.getImageData(0, 0, w, h);
		const mask = textMask(make, card, w, h);
		const fx = applyPreset(img.data, w, h, card.preset, t, mask, 1);
		putPixels(ctx, fx, w, h);
		paintType(ctx, card, "ink", 0.8);
		if (look < 0.999) putPixels(ctx, mixPixels(img.data, ctx.getImageData(0, 0, w, h).data, look), w, h);
	}
	layOverlays(ctx, card, assets, t, look);
}

export function frameCountFor(seconds: number, fps = 12): number {
	return Math.max(1, Math.round(seconds * fps));
}
