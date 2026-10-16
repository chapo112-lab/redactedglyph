/** Pixel looks for Card Maker. Each one is a different kind of damage, and none of them is allowed to eat the type. */

import type { InnerId, PresetId } from "./presets";

const TAU = Math.PI * 2;

function hash(x: number, y: number, s: number): number {
	let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s * 17) | 0, 1440662683);
	n = (n ^ (n >>> 13)) >>> 0;
	n = Math.imul(n, 1274126177);
	return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function at(w: number, h: number, x: number, y: number): number {
	if (x < 0) x = 0;
	else if (x >= w) x = w - 1;
	if (y < 0) y = 0;
	else if (y >= h) y = h - 1;
	return ((y | 0) * w + (x | 0)) * 4;
}

function smooth(a: number, b: number, t: number): number {
	const x = Math.max(0, Math.min(1, (t - a) / (b - a || 1)));
	return x * x * (3 - 2 * x);
}

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
	const rad = Math.max(1, r | 0);
	const tmp = new Float32Array(w * h);
	const out = new Float32Array(w * h);
	const div = rad * 2 + 1;
	for (let y = 0; y < h; y++) {
		const row = y * w;
		let sum = 0;
		for (let x = -rad; x <= rad; x++) sum += src[row + Math.max(0, Math.min(w - 1, x))];
		for (let x = 0; x < w; x++) {
			tmp[row + x] = sum / div;
			sum -= src[row + Math.max(0, Math.min(w - 1, x - rad))];
			sum += src[row + Math.max(0, Math.min(w - 1, x + rad + 1))];
		}
	}
	for (let x = 0; x < w; x++) {
		let sum = 0;
		for (let y = -rad; y <= rad; y++) sum += tmp[Math.max(0, Math.min(h - 1, y)) * w + x];
		for (let y = 0; y < h; y++) {
			out[y * w + x] = sum / div;
			sum -= tmp[Math.max(0, Math.min(h - 1, y - rad)) * w + x];
			sum += tmp[Math.max(0, Math.min(h - 1, y + rad + 1)) * w + x];
		}
	}
	return out;
}

function sobel(src: Uint8ClampedArray, w: number, h: number): Float32Array {
	const luma = new Float32Array(w * h);
	for (let p = 0, i = 0; p < w * h; p++, i += 4) luma[p] = src[i] * 0.3 + src[i + 1] * 0.52 + src[i + 2] * 0.18;
	const mag = new Float32Array(w * h);
	for (let y = 1; y < h - 1; y++) {
		for (let x = 1; x < w - 1; x++) {
			const i = y * w + x;
			const gx = -luma[i - w - 1] + luma[i - w + 1] - 2 * luma[i - 1] + 2 * luma[i + 1] - luma[i + w - 1] + luma[i + w + 1];
			const gy = -luma[i - w - 1] - 2 * luma[i - w] - luma[i - w + 1] + luma[i + w - 1] + 2 * luma[i + w] + luma[i + w + 1];
			mag[i] = Math.min(1, Math.hypot(gx, gy) / 220);
		}
	}
	return mag;
}

/** Magenta tube, cyan core, black ground. */
export function neonPixels(src: Uint8ClampedArray, w: number, h: number, amount = 1): Uint8ClampedArray {
	const u = w / 1080;
	const mag = sobel(src, w, h);
	const glow = boxBlur(mag, w, h, Math.max(2, Math.round(8 * u)));
	const core = boxBlur(mag, w, h, Math.max(1, Math.round(2 * u)));
	const out = new Uint8ClampedArray(src.length);
	for (let p = 0, i = 0; p < w * h; p++, i += 4) {
		const g = Math.min(1, glow[p] * 2.6) * amount;
		const c = Math.min(1, core[p] * 3.6) * amount;
		out[i] = Math.min(255, 255 * g * 0.95 + 70 * c);
		out[i + 1] = Math.min(255, 36 * g + 246 * c);
		out[i + 2] = Math.min(255, 214 * g + 255 * c);
		out[i + 3] = 255;
	}
	return out;
}

function colorPeel(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = w / 1080;
	const angle = -0.62;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	const band = Math.max(18, Math.round(h * 0.058));
	const amp = band * 0.38;
	const shift = Math.round((14 + 6 * Math.sin(t * TAU)) * u * amount);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const along = x * cos + y * sin;
			const across = -x * sin + y * cos;
			const wave = Math.sin(along * 0.035 + t * TAU) * amp + Math.sin(along * 0.095 - t * 5) * amp * 0.42;
			const pos = across + wave;
			const b = Math.floor(pos / band);
			const frac = pos - b * band;
			const dir = (b & 1) ? 1 : -1;
			const slide = dir * shift;
			const px = x + slide * cos;
			const py = y + slide * sin;
			const ox = dir * shift * 1.15;
			const oy = dir * shift * 0.28;
			const iR = at(w, h, px + ox, py + oy);
			const iG = at(w, h, px, py);
			const iB = at(w, h, px - ox, py - oy);
			const i = (y * w + x) * 4;
			out[i] = src[iR];
			out[i + 1] = src[iG + 1];
			out[i + 2] = src[iB + 2];
			out[i + 3] = 255;
			const edge = Math.min(frac, band - frac);
			const rimW = 3.4 * u;
			if (edge < rimW) {
				const rim = (1 - edge / rimW) * amount;
				out[i] = out[i] + (255 - out[i]) * rim * 0.8;
				out[i + 1] = out[i + 1] + (244 - out[i + 1]) * rim * 0.55;
				out[i + 2] = out[i + 2] + (230 - out[i + 2]) * rim * 0.35;
			}
		}
	}
	return out;
}

function radialStatic(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = w / 1080;
	const cx = w * 0.5;
	const cy = h * 0.47;
	const maxR = Math.hypot(w * 0.5, h * 0.55);
	const f = Math.round(t * 18);
	const ringAt = 0.58 + 0.06 * Math.sin(t * TAU);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const dx = x - cx;
			const dy = y - cy;
			const dist = Math.hypot(dx, dy) / maxR;
			const ang = Math.atan2(dy, dx);
			const spoke = Math.pow(Math.abs(Math.sin(ang * 16 + t * TAU)), 22);
			const ring = Math.exp(-((dist - ringAt) * (dist - ringAt)) / 0.004);
			let amt = (smooth(0.2, 1, dist) * 0.78 + spoke * 0.9 + ring * 0.55) * amount;
			if (amt > 1) amt = 1;
			const smear = amt * 14 * u;
			const pull = dist > 0.02 ? smear / (dist * maxR) : 0;
			const j = at(w, h, x - dx * pull, y - dy * pull);
			const n = hash(x >> 1, y >> 1, f);
			const i = (y * w + x) * 4;
			const noise = n * 255;
			out[i] = src[j] * (1 - amt) + noise * amt;
			out[i + 1] = src[j + 1] * (1 - amt) + noise * amt;
			out[i + 2] = src[j + 2] * (1 - amt) + noise * (0.92 + 0.08 * Math.sin(ang * 3)) * amt;
			out[i + 3] = 255;
			if (n > 0.985 && dist > 0.28) {
				out[i] = 255; out[i + 1] = 255; out[i + 2] = 255;
			}
		}
	}
	return out;
}

function heartField(nx: number, ny: number): number {
	const x = nx;
	const y = -ny * 0.92;
	const a = x * x + y * y - 1;
	return a * a * a - x * x * y * y * y;
}

function prismHearts(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = src.slice();
	const u = w / 1080;
	const minD = Math.min(w, h);
	const hearts = [
		{ x: 0.15, y: 0.16, s: 0.2, faint: 1 },
		{ x: 0.86, y: 0.18, s: 0.15, faint: 1 },
		{ x: 0.12, y: 0.8, s: 0.17, faint: 1 },
		{ x: 0.86, y: 0.78, s: 0.19, faint: 1 },
		{ x: 0.5, y: 0.44, s: 0.3, faint: 0.42 },
	];
	for (const heart of hearts) {
		const hx = heart.x * w + Math.sin(t * TAU + heart.x * 8) * 10 * u;
		const hy = heart.y * h + Math.cos(t * TAU * 0.8 + heart.y * 6) * 8 * u;
		const rad = heart.s * minD;
		const x0 = Math.max(0, Math.floor(hx - rad * 1.3));
		const x1 = Math.min(w - 1, Math.ceil(hx + rad * 1.3));
		const y0 = Math.max(0, Math.floor(hy - rad * 1.3));
		const y1 = Math.min(h - 1, Math.ceil(hy + rad * 1.3));
		for (let y = y0; y <= y1; y++) {
			for (let x = x0; x <= x1; x++) {
				const nx = (x - hx) / rad;
				const ny = (y - hy) / rad;
				const field = heartField(nx, ny);
				if (field > 0.08) continue;
				const i = (y * w + x) * 4;
				const inside = field < 0 ? Math.min(1, -field * 1.4) : 0;
				const rim = field < 0.08 && field > -0.12 ? 1 - Math.abs(field) / 0.12 : 0;
				const prism = (6 + inside * 16) * u * heart.faint * amount;
				const iR = at(w, h, x - prism, y - prism * 0.3);
				const iB = at(w, h, x + prism, y + prism * 0.15);
				if (inside > 0) {
					const k = inside * heart.faint * amount;
					out[i] = src[i] * (1 - k) + src[iR] * k;
					out[i + 1] = src[i + 1] * (1 - k * 0.65) + src[i + 1] * k * 0.35 + 40 * k;
					out[i + 2] = src[i + 2] * (1 - k) + src[iB + 2] * k;
				}
				if (rim > 0) {
					const m = rim * heart.faint * amount;
					out[i] = out[i] + (255 - out[i]) * m * 0.85;
					out[i + 1] = out[i + 1] + (120 - out[i + 1]) * m * 0.45;
					out[i + 2] = out[i + 2] + (210 - out[i + 2]) * m * 0.7;
				}
			}
		}
	}
	return out;
}

function pixelMelt(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = w / 1080;
	const block = Math.max(4, Math.round(7 * u));
	const lineBase = h * (0.42 + 0.025 * Math.sin(t * TAU));
	for (let x = 0; x < w; x++) {
		const drip = hash(x >> 3, 3, 1) > 0.86 ? h * 0.1 : 0;
		const start = lineBase + Math.sin(x * 0.03 + t * 4) * h * 0.04 - drip;
		for (let y = 0; y < h; y++) {
			const i = (y * w + x) * 4;
			if (y < start) {
				out[i] = src[i]; out[i + 1] = src[i + 1]; out[i + 2] = src[i + 2]; out[i + 3] = 255;
				continue;
			}
			const fall = (y - start) * amount;
			const qx = x + Math.round(Math.sin(y * 0.08 + t * 5) * 3 * u * amount);
			const yR = Math.round((start + fall * 0.22) / block) * block;
			const yG = Math.round((start + fall * 0.3) / block) * block;
			const yB = Math.round((start + fall * 0.38) / block) * block;
			const r = at(w, h, qx - block, yR);
			const g = at(w, h, qx, yG);
			const b = at(w, h, qx + 2, yB);
			out[i] = src[r];
			out[i + 1] = src[g + 1];
			out[i + 2] = src[b + 2];
			out[i + 3] = 255;
		}
	}
	return out;
}

function vhsTracking(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = w / 1080;
	const f = Math.round(t * 12);
	const bands = [0, 1, 2].map((k) => ((t * 0.7 + k * 0.33) % 1) * h);
	const bar = h * (0.9 + 0.04 * Math.sin(t * 40));
	for (let y = 0; y < h; y++) {
		let tear = Math.sin(y * 0.012 + t * 9) * 3 * u;
		let snow = 0;
		for (let k = 0; k < bands.length; k++) {
			const d = Math.abs(y - bands[k]);
			const half = h * 0.03;
			if (d < half) {
				const n = 1 - d / half;
				tear += (k % 2 === 0 ? 1 : -1) * (36 * n) * u * amount;
				snow = Math.max(snow, n);
			}
		}
		const head = Math.abs(y - bar) < h * 0.012;
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			if (head) {
				out[i] = out[i + 1] = out[i + 2] = 8;
				out[i + 3] = 255;
				continue;
			}
			const sx = x + tear;
			const chroma = 4 * u;
			const r = at(w, h, sx - chroma, y);
			const g = at(w, h, sx, y);
			const b = at(w, h, sx + chroma, y);
			let R = src[r], G = src[g + 1], B = src[b + 2];
			if (snow > 0.05) {
				const n = hash(x >> 1, y, f);
				const m = snow * 0.72 * amount;
				R = R * (1 - m) + n * 255 * m;
				G = G * (1 - m) + n * 255 * m;
				B = B * (1 - m) + n * 220 * m;
			}
			const scan = y % 2 === 0 ? 0.9 : 1;
			out[i] = R * scan;
			out[i + 1] = G * scan;
			out[i + 2] = B * scan;
			out[i + 3] = 255;
		}
	}
	return out;
}

function peelUpLeft(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = w / 1080;
	const cx = w * 1.12;
	const cy = h * 1.08;
	const radius = Math.hypot(w, h) * (0.74 + 0.04 * Math.sin(t * TAU));
	const shift = Math.round(42 * u * amount);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const wave = Math.sin(x * 0.02 + y * 0.01 + t * 3) * 8 * u;
			const dist = Math.hypot(x - cx, y - cy) + wave;
			const i = (y * w + x) * 4;
			const rim = 4 * u;
			const shadow = 18 * u;
			if (dist > radius + rim) {
				const j = at(w, h, x + shift, y + Math.round(shift * 0.72));
				out[i] = src[j] * 0.62 + 18;
				out[i + 1] = src[j + 1] * 0.58 + 16;
				out[i + 2] = Math.min(255, src[j + 2] * 0.78 + 48);
				out[i + 3] = 255;
			} else if (dist > radius - rim) {
				out[i] = 248; out[i + 1] = 240; out[i + 2] = 228; out[i + 3] = 255;
			} else if (dist > radius - shadow) {
				const k = (radius - dist) / shadow;
				const shade = 0.42 + 0.58 * k;
				out[i] = src[i] * shade;
				out[i + 1] = src[i + 1] * shade * 0.96;
				out[i + 2] = src[i + 2] * shade * 0.9;
				out[i + 3] = 255;
			} else {
				out[i] = src[i]; out[i + 1] = src[i + 1]; out[i + 2] = src[i + 2]; out[i + 3] = 255;
			}
		}
	}
	return out;
}

function scanlineFlicker(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = Math.max(0.35, w / 1080);
	const sweep = (t * h * 1.15) % h;
	const f = Math.round(t * 14);
	const band = 22 * u;
	for (let y = 0; y < h; y++) {
		let grille = 1;
		const m = y % 4;
		if (m === 0) grille = 0.55;
		else if (m === 1) grille = 0.82;
		else if (m === 2) grille = 0.94;
		const dy = Math.min(Math.abs(y - sweep), h - Math.abs(y - sweep));
		const flash = Math.exp(-(dy * dy) / (band * band));
		const flick = hash(2, y >> 1, f) > 0.992 ? 1.55 : hash(4, y, f) > 0.997 ? 0.45 : 1;
		const gain = grille * flick;
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			const r = at(w, h, x - u, y);
			const b = at(w, h, x + u, y);
			const R = src[r] * (1 - amount) + src[r] * gain * amount;
			const G = src[i + 1] * (1 - amount) + src[i + 1] * gain * amount;
			const B = src[b + 2] * (1 - amount) + src[b + 2] * gain * amount;
			out[i] = Math.min(255, R + flash * 90 * amount);
			out[i + 1] = Math.min(255, G + flash * 100 * amount);
			out[i + 2] = Math.min(255, B + flash * 80 * amount);
			out[i + 3] = 255;
		}
	}
	return out;
}

function datamosh(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = w / 1080;
	const block = Math.max(10, Math.round(26 * u));
	const nx = Math.ceil(w / block);
	const ny = Math.ceil(h / block);
	const motion = new Float32Array(nx * ny);
	const step = Math.floor(t * 6) % 6;
	for (let by = 0; by < ny; by++) {
		for (let bx = 0; bx < nx; bx++) {
			const gate = hash(bx, by, step) > 0.55 ? 1 : 0.08;
			motion[by * nx + bx] = Math.sin(bx * 0.9 + by * 0.2 + t * TAU) * 78 * u * gate * amount;
		}
	}
	for (let by = 0; by < ny; by++) {
		for (let bx = 0; bx < nx; bx++) {
			const i = by * nx + bx;
			const left = motion[by * nx + Math.max(0, bx - 1)];
			const right = motion[by * nx + Math.min(nx - 1, bx + 1)];
			motion[i] = motion[i] * 0.5 + left * 0.25 + right * 0.25;
		}
	}
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const bx = Math.min(nx - 1, (x / block) | 0);
			const by = Math.min(ny - 1, (y / block) | 0);
			const m = motion[by * nx + bx];
			const corrupt = hash(bx, by, 11) > 0.88;
			const sy = corrupt ? y - block : y;
			const j = at(w, h, x - m, sy);
			const i = (y * w + x) * 4;
			let R = src[j], G = src[j + 1], B = src[j + 2];
			if (Math.abs(m) > 18 * u) {
				const l = (R + G + B) / 3;
				const k = 0.35;
				R = R * (1 - k) + l * k;
				G = G * (1 - k) + l * (k + 0.04);
				B = B * (1 - k) + l * (k - 0.05);
			}
			out[i] = R; out[i + 1] = G; out[i + 2] = B; out[i + 3] = 255;
		}
	}
	return out;
}

function greyStaticGhost(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = w / 1080;
	const f = Math.round(t * 14);
	const ox = Math.round(Math.cos(t * TAU) * 11 * u * amount);
	const oy = Math.round(Math.sin(t * TAU * 0.8) * 7 * u * amount);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			const j = at(w, h, x + ox, y + oy);
			const l = src[i] * 0.3 + src[i + 1] * 0.52 + src[i + 2] * 0.18;
			const g = src[j] * 0.3 + src[j + 1] * 0.52 + src[j + 2] * 0.18;
			const echo = 0.42 * amount;
			let v = l * (1 - echo) + g * echo;
			v += (hash(x >> 1, y >> 1, f) - 0.5) * 64 * amount;
			if (v < 0) v = 0;
			else if (v > 255) v = 255;
			const keep = 0.2;
			out[i] = v * (1 - keep) + src[i] * keep;
			out[i + 1] = v * (1 - keep) + src[i + 1] * keep;
			out[i + 2] = v * (1 - keep) + src[i + 2] * keep;
			out[i + 3] = 255;
		}
	}
	return out;
}

function monoNoirGlitch(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = w / 1080;
	const step = Math.floor(t * 8);
	const band = Math.max(3, Math.round(5 * u));
	const contrast = 1.45 + 0.55 * amount;
	for (let y = 0; y < h; y++) {
		const by = (y / band) | 0;
		let shift = 0;
		if (hash(by, 2, step) > 0.84) shift = Math.round((hash(by, 9, step) - 0.5) * 42 * u * amount);
		for (let x = 0; x < w; x++) {
			const j = at(w, h, x + shift, y);
			const l = src[j] * 0.3 + src[j + 1] * 0.52 + src[j + 2] * 0.18;
			let c = (l - 128) * contrast + 128;
			if (c < 0) c = 0;
			else if (c > 255) c = 255;
			const i = (y * w + x) * 4;
			out[i] = c;
			out[i + 1] = c;
			out[i + 2] = c * 0.96;
			out[i + 3] = 255;
		}
	}
	return out;
}

function softHoloFoil(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const shift = (t * 0.35) % 1;
	const rows: [number, number, number][] = new Array(h);
	for (let y = 0; y < h; y++) rows[y] = foilAt(shift + (y / h) * 0.4);
	for (let y = 0; y < h; y++) {
		const row = rows[y];
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			const sheen = Math.pow(Math.max(0, Math.sin((x / w) * 3.1 + (y / h) * 1.3 + t * TAU)), 8);
			const k = (0.26 + sheen * 0.38) * amount;
			const col = foilAt(shift + (x / w) * 0.18);
			const tr = (row[0] + col[0]) * 0.5;
			const tg = (row[1] + col[1]) * 0.5;
			const tb = (row[2] + col[2]) * 0.5;
			out[i] = src[i] * (1 - k) + tr * k;
			out[i + 1] = src[i + 1] * (1 - k) + tg * k;
			out[i + 2] = src[i + 2] * (1 - k) + tb * k;
			out[i + 3] = 255;
		}
	}
	return out;
}

/** Edge tubes on top of the picture. Neon Outline still replaces the frame with black. */
function neonTubeEdge(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const u = w / 1080;
	const mag = sobel(src, w, h);
	const glow = boxBlur(mag, w, h, Math.max(1, Math.round(3 * u)));
	const out = new Uint8ClampedArray(src.length);
	const pulse = 0.82 + 0.18 * Math.sin(t * TAU);
	for (let p = 0, i = 0; p < w * h; p++, i += 4) {
		const edge = Math.min(1, mag[p] * 3.4) * amount * pulse;
		const halo = Math.min(1, glow[p] * 2.8) * amount * pulse;
		out[i] = Math.min(255, src[i] + 255 * halo * 0.9 + 40 * edge);
		out[i + 1] = Math.min(255, src[i + 1] + 30 * halo + 230 * edge);
		out[i + 2] = Math.min(255, src[i + 2] + 255 * halo * 0.75 + 255 * edge * 0.35);
		out[i + 3] = 255;
	}
	return out;
}

const THERMAL: [number, number, number][] = [
	[8, 0, 24],
	[78, 0, 130],
	[170, 12, 90],
	[220, 48, 24],
	[255, 150, 20],
	[255, 230, 90],
	[255, 252, 236],
];

function thermalAt(t: number): [number, number, number] {
	const x = Math.max(0, Math.min(1, t)) * (THERMAL.length - 1);
	const i = x | 0;
	const f = x - i;
	const a = THERMAL[i];
	const b = THERMAL[Math.min(i + 1, THERMAL.length - 1)];
	return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

function thermal(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = Math.max(1, w / 1080);
	const wobble = Math.sin(t * TAU) * 2 * u * amount;
	const k = 0.86 * amount;
	for (let y = 0; y < h; y++) {
		const drift = wobble * Math.sin(y * 0.04);
		for (let x = 0; x < w; x++) {
			const j = at(w, h, x + drift, y);
			const l = (src[j] * 0.3 + src[j + 1] * 0.52 + src[j + 2] * 0.18) / 255;
			const heat = Math.max(0, Math.min(1, (l - 0.06) / 0.86));
			const c = thermalAt(heat);
			const i = (y * w + x) * 4;
			out[i] = src[i] * (1 - k) + c[0] * k;
			out[i + 1] = src[i + 1] * (1 - k) + c[1] * k;
			out[i + 2] = src[i + 2] * (1 - k) + c[2] * k;
			out[i + 3] = 255;
		}
	}
	return out;
}

function chromeTear(src: Uint8ClampedArray, w: number, h: number, t: number, amount: number): Uint8ClampedArray {
	const out = new Uint8ClampedArray(src.length);
	const u = w / 1080;
	const tears = [0.2, 0.47, 0.74].map((p, i) => ((p + t * (0.12 + i * 0.04)) % 1) * h);
	const reach = h * 0.04;
	const specY = ((t * 0.45) % 1) * h;
	for (let y = 0; y < h; y++) {
		let band = 0;
		let shift = 0;
		for (let k = 0; k < tears.length; k++) {
			const d = Math.abs(y - tears[k]);
			if (d < reach) {
				const n = 1 - d / reach;
				if (n > band) band = n;
				shift += n * 16 * u * (k % 2 === 0 ? -1 : 1);
			}
		}
		const spec = Math.exp(-((y - specY) * (y - specY)) / (h * h * 0.004));
		for (let x = 0; x < w; x++) {
			const j = at(w, h, x + shift * amount, y);
			const l = (src[j] + src[j + 1] + src[j + 2]) / 3;
			const silver = l * 0.45 + 168;
			const k = band * 0.78 * amount;
			const i = (y * w + x) * 4;
			const shine = spec * 0.4 * amount;
			out[i] = Math.min(255, src[j] * (1 - k) + silver * k + 255 * shine);
			out[i + 1] = Math.min(255, src[j + 1] * (1 - k) + (silver + 6) * k + 248 * shine);
			out[i + 2] = Math.min(255, src[j + 2] * (1 - k) + (silver + 22) * k + 255 * shine);
			out[i + 3] = 255;
		}
	}
	return out;
}

function blendProtect(
	src: Uint8ClampedArray,
	fx: Uint8ClampedArray,
	protect: Uint8Array | null,
	amount: number,
): Uint8ClampedArray {
	if (amount >= 0.999 && !protect) return fx;
	const out = new Uint8ClampedArray(src.length);
	const pixels = src.length / 4;
	for (let p = 0, i = 0; p < pixels; p++, i += 4) {
		let a = amount;
		if (protect) a *= 1 - (protect[p] / 255) * 0.78;
		out[i] = src[i] + (fx[i] - src[i]) * a;
		out[i + 1] = src[i + 1] + (fx[i + 1] - src[i + 1]) * a;
		out[i + 2] = src[i + 2] + (fx[i + 2] - src[i + 2]) * a;
		out[i + 3] = 255;
	}
	return out;
}

export function applyPreset(
	src: Uint8ClampedArray,
	w: number,
	h: number,
	preset: PresetId | InnerId,
	t: number,
	protect: Uint8Array | null,
	amount = 1,
): Uint8ClampedArray {
	if (preset === "none" || preset === "holographic-ghost") return src.slice();
	const tt = ((t % 1) + 1) % 1;
	let fx: Uint8ClampedArray;
	switch (preset) {
		case "color-peel": fx = colorPeel(src, w, h, tt, amount); break;
		case "radial-static": fx = radialStatic(src, w, h, tt, amount); break;
		case "prism-hearts": fx = prismHearts(src, w, h, tt, amount); break;
		case "pixel-melt": fx = pixelMelt(src, w, h, tt, amount); break;
		case "vhs-tracking": fx = vhsTracking(src, w, h, tt, amount); break;
		case "peel-up-left": fx = peelUpLeft(src, w, h, tt, amount); break;
		case "scanline-flicker": fx = scanlineFlicker(src, w, h, tt, amount); break;
		case "datamosh-smear": fx = datamosh(src, w, h, tt, amount); break;
		case "neon-outline": fx = neonPixels(src, w, h, amount); break;
		case "grey-static-ghost": fx = greyStaticGhost(src, w, h, tt, amount); break;
		case "mono-noir-glitch": fx = monoNoirGlitch(src, w, h, tt, amount); break;
		case "soft-holo-foil": fx = softHoloFoil(src, w, h, tt, amount); break;
		case "neon-tube-edge": fx = neonTubeEdge(src, w, h, tt, amount); break;
		case "thermal": fx = thermal(src, w, h, tt, amount); break;
		case "chrome-tear": fx = chromeTear(src, w, h, tt, amount); break;
		default: fx = src.slice();
	}
	return blendProtect(src, fx, protect, preset === "neon-outline" ? 1 : 1);
}

/** Iridescent foil colors. `h` wraps around the wheel. */
export function holoRgb(h: number): [number, number, number] {
	return foilAt(h);
}

/** Where each ghost sits, and which hue it wears. The drift loops. */
export function ghostLayers(t: number, count = 5): { ox: number; oy: number; alpha: number; hue: number }[] {
	const layers = [];
	for (let i = 0; i < count; i++) {
		const ang = t * TAU + i * 0.95;
		const rad = 5 + i * 4.5;
		layers.push({
			ox: Math.cos(ang) * rad,
			oy: Math.sin(ang * 0.85 + 0.4) * rad * 0.72,
			alpha: 0.16 + (i / count) * 0.2,
			hue: (i / count + t * 0.35) % 1,
		});
	}
	return layers;
}

/** Subtle chromatic fringe and a dusting of static. In place. */
export function ghostFinish(data: Uint8ClampedArray, w: number, h: number, t: number): void {
	const src = data.slice();
	const f = Math.round(t * 16);
	const u = Math.max(1, Math.round(w / 1080));
	for (let y = 1; y < h - 1; y++) {
		for (let x = 1; x < w - 1; x++) {
			const i = (y * w + x) * 4;
			const l = src[i] * 0.3 + src[i + 1] * 0.5 + src[i + 2] * 0.2;
			const r = src[i + 4] * 0.3 + src[i + 5] * 0.5 + src[i + 6] * 0.2;
			if (Math.abs(l - r) > 26) {
				const left = at(w, h, x - u, y);
				const right = at(w, h, x + u, y);
				data[i] = Math.min(255, src[left] * 0.65 + src[i] * 0.35 + 18);
				data[i + 2] = Math.min(255, src[right + 2] * 0.65 + src[i + 2] * 0.35 + 14);
			}
			if (hash(x, y, f) > 0.992) {
				const n = hash(y, x, f) * 50 - 18;
				data[i] = Math.max(0, Math.min(255, data[i] + n));
				data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
				data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
			}
		}
	}
}

const FOIL: [number, number, number][] = [
	[255, 186, 224],
	[255, 220, 160],
	[186, 255, 214],
	[160, 236, 255],
	[206, 186, 255],
	[255, 186, 224],
];

function foilAt(h: number): [number, number, number] {
	const x = (((h % 1) + 1) % 1) * (FOIL.length - 1);
	const i = x | 0;
	const f = x - i;
	const a = FOIL[i];
	const b = FOIL[i + 1];
	return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** Tint a layer toward a drifting foil color. Dark pixels stay quiet. */
export function foilTint(data: Uint8ClampedArray, w: number, h: number, hue: number, t: number): void {
	const rowColor: [number, number, number][] = new Array(h);
	for (let y = 0; y < h; y++) rowColor[y] = foilAt(hue + (y / h) * 0.18 + t * 0.05);
	const xColor: [number, number, number][] = new Array(64);
	for (let k = 0; k < 64; k++) xColor[k] = foilAt(k / 64 * 0.22);
	for (let y = 0; y < h; y++) {
		const base = rowColor[y];
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			const l = (data[i] + data[i + 1] + data[i + 2]) / 3;
			const k = 0.25 + 0.62 * (l / 255);
			const shift = xColor[(x * 64 / w) | 0];
			const tr = (base[0] + shift[0]) * 0.5;
			const tg = (base[1] + shift[1]) * 0.5;
			const tb = (base[2] + shift[2]) * 0.5;
			data[i] = data[i] * (1 - k) + tr * k;
			data[i + 1] = data[i + 1] * (1 - k) + tg * k;
			data[i + 2] = data[i + 2] * (1 - k) + tb * k;
		}
	}
}
