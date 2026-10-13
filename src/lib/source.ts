/** Load what the user drops in and hand back its pixels. */
export interface Source { name: string; kind: "image" | "svg" | "text"; width: number; height: number; pixels: Uint8ClampedArray; preview: string }

const MAX = 1200;

function toPixels(img: CanvasImageSource, w: number, h: number) {
	const s = Math.min(1, MAX / Math.max(w, h));
	const c = document.createElement("canvas");
	c.width = Math.max(1, Math.round(w * s));
	c.height = Math.max(1, Math.round(h * s));
	const ctx = c.getContext("2d", { willReadFrequently: true })!;
	ctx.drawImage(img, 0, 0, c.width, c.height);
	return { canvas: c, width: c.width, height: c.height, pixels: ctx.getImageData(0, 0, c.width, c.height).data };
}

export async function loadFile(file: File): Promise<Source> {
	const svg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
	const url = URL.createObjectURL(file);
	try {
		const img = new Image();
		img.src = url;
		await img.decode();
		let w = img.naturalWidth, h = img.naturalHeight;
		if (svg && (!w || !h || Math.max(w, h) < 800)) {
			// SVGs scale cleanly; draw them big so thin lines survive.
			const k = 1000 / Math.max(w || 1, h || 1);
			w = Math.round((w || 1000) * k); h = Math.round((h || 1000) * k);
		}
		const p = toPixels(img, w, h);
		return { name: file.name, kind: svg ? "svg" : "image", width: p.width, height: p.height, pixels: p.pixels, preview: p.canvas.toDataURL() };
	} finally {
		URL.revokeObjectURL(url);
	}
}

/** Words as a source: white text on a clear background, so letters become art. */
export function textSource(text: string, font = "900 160px system-ui, sans-serif"): Source {
	const lines = (text || " ").split("\n");
	const c = document.createElement("canvas");
	const ctx = c.getContext("2d", { willReadFrequently: true })!;
	ctx.font = font;
	const w = Math.max(...lines.map((l) => ctx.measureText(l).width), 10) + 40;
	const lh = 180;
	c.width = Math.ceil(w); c.height = lines.length * lh + 20;
	ctx.font = font;
	ctx.fillStyle = "#fff";
	ctx.textBaseline = "top";
	lines.forEach((l, i) => ctx.fillText(l, 20, 10 + i * lh));
	return { name: "text", kind: "text", width: c.width, height: c.height, pixels: ctx.getImageData(0, 0, c.width, c.height).data, preview: c.toDataURL() };
}

/** A built-in demo picture: a soft circle with a face-ish highlight. */
export function demoSource(): Source {
	const c = document.createElement("canvas");
	c.width = 600; c.height = 600;
	const ctx = c.getContext("2d", { willReadFrequently: true })!;
	const g = ctx.createRadialGradient(240, 220, 30, 300, 300, 280);
	g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "#7fa4ff"); g.addColorStop(1, "rgba(20,30,80,0)");
	ctx.fillStyle = g; ctx.beginPath(); ctx.arc(300, 300, 280, 0, Math.PI * 2); ctx.fill();
	ctx.fillStyle = "#0b0d12";
	ctx.beginPath(); ctx.arc(220, 260, 40, 0, Math.PI * 2); ctx.arc(380, 260, 40, 0, Math.PI * 2); ctx.fill();
	ctx.lineWidth = 26; ctx.strokeStyle = "#0b0d12"; ctx.beginPath(); ctx.arc(300, 330, 120, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
	return { name: "demo", kind: "image", width: 600, height: 600, pixels: ctx.getImageData(0, 0, 600, 600).data, preview: c.toDataURL() };
}
