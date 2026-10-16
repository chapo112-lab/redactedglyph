import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCanvas } from "@napi-rs/canvas";
import { PRESETS, UNSAID, gifExportSizes, resolveGifSize, resolvePreset, cardCopy, clampSeconds } from "./presets";
import { fitConfession, measureApprox } from "./layout";
import { CardParseError, parseCards, safeId } from "./parse";
import { ghostLayers } from "./effects";
import { applyOverlays } from "./overlays";
import { encodeShareGif } from "./gif";
import { paintCard, type CardCanvas, type MakeCanvas } from "./paint";
import { registerCardFonts } from "../../../server/render-cards";

test("sixteen looks plus None, with Color Peel leading and HOLOGRAPHIC GHOST as the key", () => {
	expect(PRESETS).toHaveLength(17);
	expect(new Set(PRESETS.map((p) => p.id)).size).toBe(17);
	expect(PRESETS[0].id).toBe("color-peel");
	expect(PRESETS[0].lead).toBe(true);
	expect(PRESETS.find((p) => p.id === "holographic-ghost")?.label).toBe("HOLOGRAPHIC GHOST");
	expect(PRESETS.find((p) => p.id === "none")?.label).toBe("None");
	expect(resolvePreset("Color Peel")).toBe("color-peel");
	expect(resolvePreset("HOLOGRAPHIC GHOST")).toBe("holographic-ghost");
	expect(resolvePreset("peel up left")).toBe("peel-up-left");
	expect(resolvePreset("None")).toBe("none");
	expect(resolvePreset("Grey Static Ghost")).toBe("grey-static-ghost");
	expect(resolvePreset("Mono Noir Glitch")).toBe("mono-noir-glitch");
	expect(resolvePreset("Soft Holo Foil")).toBe("soft-holo-foil");
	expect(resolvePreset("Neon Tube Edge")).toBe("neon-tube-edge");
	expect(resolvePreset("Thermal")).toBe("thermal");
	expect(resolvePreset("Chrome Tear")).toBe("chrome-tear");
	expect(resolvePreset("nope")).toBeNull();
});

test("the card carries the Unsaid link and handle", () => {
	expect(cardCopy({ handle: "" })).toEqual({ brand: "UNSAID", link: UNSAID.link, handle: "@el_chapo_GB" });
	expect(cardCopy({ handle: "someone" }).handle).toBe("@someone");
	expect(UNSAID.link).toBe("unsaid.fyi/el_chapo_GB");
	expect(cardCopy({ handle: "", showLink: false })).toEqual({ brand: "UNSAID", link: "", handle: "" });
	expect(cardCopy({ handle: "@el_chapo_GB", showLink: false }).handle).toBe("");
	expect(cardCopy({ handle: "friend", showLink: false }).handle).toBe("@friend");
	expect(cardCopy({ handle: "friend", showLink: false, customLink: "https://unsaid.fyi/friend" }).link).toBe("unsaid.fyi/friend");
	expect(cardCopy({ handle: "", showLink: true, customLink: "unsaid.fyi/x" }).link).toBe("unsaid.fyi/x");
});

test("a long confession shrinks instead of overflowing", () => {
	const short = fitConfession("I never sent it.", 900, 400);
	const long = fitConfession("I wrote it down and then I wrote it down again and then I closed the note and the words were still there in the morning and the morning after that.", 900, 280);
	expect(short.fontPx).toBeGreaterThan(long.fontPx);
	expect(long.lines.length).toBeGreaterThan(1);
	expect(long.lines.length * long.lineHeight).toBeLessThanOrEqual(280 + 1);
	for (const line of long.lines) expect(measureApprox(line, long.fontPx)).toBeLessThanOrEqual(900 + 1);
	expect(clampSeconds(9)).toBe(4);
	expect(clampSeconds(1)).toBe(2);
});

test("JSON and CSV batches name a folder per id", () => {
	const json = parseCards(JSON.stringify([
		{ id: "a-1", text: "Hello", preset: "Color Peel", notes: "first" },
		{ id: "b", text: "Again", preset: "holographic-ghost", inner: "vhs tracking", subtitle: "night", handle: "@el_chapo_GB" },
	]));
	expect(json.map((c) => c.id)).toEqual(["a-1", "b"]);
	expect(json[0].preset).toBe("color-peel");
	expect(json[0].notes).toBe("first");
	expect(json[1].inner).toBe("vhs-tracking");
	expect(json[1].subtitle).toBe("night");
	const csv = parseCards('id,text,preset,notes\n"c,1","She said ""stay""",Neon Outline,keep\n');
	expect(csv[0].id).toBe("c-1");
	expect(csv[0].text).toBe('She said "stay"');
	expect(csv[0].preset).toBe("neon-outline");
	expect(() => parseCards('[{"id":"../etc","text":"x","preset":"Color Peel"}]')).toThrow(CardParseError);
	expect(() => safeId("..")).toThrow(CardParseError);
	expect(() => parseCards('[{"id":"a","text":"x","preset":"Color Peel"},{"id":"a","text":"y","preset":"Color Peel"}]')).toThrow(/share the id/);
});

test("batch rows keep look intensity, background sliders, overlays and gif size", () => {
	const [card] = parseCards(JSON.stringify([{
		id: "quiet",
		text: "Hello",
		preset: "None",
		lookAmount: 0.4,
		bgBrightness: 1.6,
		bgOpacity: 0.5,
		overlays: "scanlines:0.3; film grain; soft vignette:0.8",
		size: "both",
	}]));
	expect(card.preset).toBe("none");
	expect(card.lookAmount).toBe(0.4);
	expect(card.bgBrightness).toBe(1.6);
	expect(card.bgOpacity).toBe(0.5);
	expect(card.gifSize).toBe("both");
	expect(card.overlays?.map((o) => o.id)).toEqual(["scanlines", "grain", "vignette"]);
	expect(card.overlays?.[0].amount).toBe(0.3);
	expect(card.overlays?.[2].amount).toBe(0.8);
	const mapped = parseCards(JSON.stringify([{ id: "m", text: "Hi", preset: "Thermal", overlays: { dust: 0.2, nope: 1 } }]));
	expect(mapped[0].preset).toBe("thermal");
	expect(mapped[0].overlays).toEqual([{ id: "dust", amount: 0.2 }]);
	expect(mapped[0].lookAmount).toBe(1);
	expect(mapped[0].gifSize).toBeUndefined();
});

test("gif sizes are full, a 480-wide share, or both", () => {
	expect(gifExportSizes("full")[0]).toMatchObject({ width: 1080, height: 1350, file: "loop.gif", share: false });
	expect(gifExportSizes("small")[0]).toMatchObject({ width: 480, height: 600, file: "loop-small.gif", share: true });
	expect(gifExportSizes("both").map((s) => s.id)).toEqual(["full", "small"]);
	expect(gifExportSizes("both", 0.25)).toHaveLength(1);
	expect(resolveGifSize("share")).toBe("small");
	expect(resolveGifSize("ALL")).toBe("both");
	expect(resolveGifSize(undefined)).toBe("full");
});

test("overlays stack and a share gif stays under 2 MB", () => {
	const src = new Uint8ClampedArray(48 * 60 * 4);
	for (let i = 0; i < src.length; i += 4) {
		src[i] = (i / 4) % 255;
		src[i + 1] = 80;
		src[i + 2] = 140;
		src[i + 3] = 255;
	}
	const one = applyOverlays(src, 48, 60, 0.2, [{ id: "scanlines", amount: 0.8 }]);
	const two = applyOverlays(src, 48, 60, 0.2, [{ id: "scanlines", amount: 0.8 }, { id: "vignette", amount: 0.9 }]);
	expect(applyOverlays(src, 48, 60, 0.2, [])).toBe(src);
	expect(one).not.toBe(src);
	let differ = false;
	for (let i = 0; i < one.length; i++) if (one[i] !== two[i]) differ = true;
	expect(differ).toBe(true);
	const frames: Uint8ClampedArray[] = [];
	for (let f = 0; f < 8; f++) {
		const frame = new Uint8ClampedArray(120 * 150 * 4);
		for (let y = 0; y < 150; y++) {
			for (let x = 0; x < 120; x++) {
				const i = (y * 120 + x) * 4;
				frame[i] = (x * 3 + f * 20) % 256;
				frame[i + 1] = (y * 2) % 256;
				frame[i + 2] = (x + y + f * 8) % 256;
				frame[i + 3] = 255;
			}
		}
		frames.push(frame);
	}
	const gif = encodeShareGif(frames, 120, 150, 80, 2_000_000);
	expect(gif.byteLength).toBeLessThanOrEqual(2_000_000);
	expect(String.fromCharCode(...gif.subarray(0, 6))).toBe("GIF89a");
});

test("ghost layers drift and can carry another look", () => {
	const a = ghostLayers(0);
	const b = ghostLayers(0.25);
	expect(a.length).toBeGreaterThanOrEqual(5);
	expect(a[0].hue).not.toBe(b[0].hue);
	expect(a.map((l) => l.ox + l.oy).join(",")).not.toBe(b.map((l) => l.ox + l.oy).join(","));
});

test("the launcher still starts glyph the same way", () => {
	const sh = readFileSync("launchers/redacted.sh", "utf8");
	expect(sh).toContain('glyph) echo "bun run dev --host 127.0.0.1 --port $port --strictPort"');
	expect(sh).toContain("8797");
	expect(sh).toContain('glyph) echo "${REDACTED_GLYPH_PORT:-8797}"');
});

const make: MakeCanvas = (w, h) => createCanvas(w, h) as unknown as CardCanvas;

function signature(data: Uint8ClampedArray, w: number, h: number) {
	let s = "";
	for (let gy = 0; gy < 10; gy++) {
		for (let gx = 0; gx < 10; gx++) {
			const x = Math.min(w - 1, ((gx + 0.5) * w / 10) | 0);
			const y = Math.min(h - 1, ((gy + 0.5) * h / 10) | 0);
			const i = (y * w + x) * 4;
			s += ((data[i] * 3 + data[i + 1] * 6 + data[i + 2]) / 160 | 0).toString(16);
		}
	}
	return s;
}

test("every preset paints a different, readable card", () => {
	registerCardFonts();
	const w = 360;
	const h = 450;
	const seen = new Set<string>();
	for (const preset of PRESETS) {
		const canvas = createCanvas(w, h);
		paintCard(canvas as unknown as CardCanvas, {
			id: preset.id,
			text: "I never sent the apology.",
			subtitle: preset.id === "holographic-ghost" ? "for the night" : "",
			handle: "@el_chapo_GB",
			preset: preset.id,
			inner: "none",
			scene: "dusk",
			notes: "",
			seconds: 3,
		}, {}, 4, 12, make);
		const data = canvas.getContext("2d").getImageData(0, 0, w, h).data;
		const sig = signature(data, w, h);
		expect(seen.has(sig)).toBe(false);
		seen.add(sig);
		let sum = 0;
		let sum2 = 0;
		let n = 0;
		for (let y = (h * 0.38) | 0; y < ((h * 0.62) | 0); y += 2) {
			for (let x = (w * 0.25) | 0; x < ((w * 0.75) | 0); x += 2) {
				const i = (y * w + x) * 4;
				const l = data[i] * 0.3 + data[i + 1] * 0.5 + data[i + 2] * 0.2;
				sum += l; sum2 += l * l; n++;
			}
		}
		const mean = sum / n;
		const variance = sum2 / n - mean * mean;
		expect(variance).toBeGreaterThan(80);
	}
}, 120_000);

test("neon is a magenta tube with a cyan core on black", () => {
	registerCardFonts();
	const w = 360;
	const h = 450;
	const canvas = createCanvas(w, h);
	paintCard(canvas as unknown as CardCanvas, {
		id: "neon", text: "Say it.", subtitle: "", handle: "", preset: "neon-outline", inner: "none", scene: "void", notes: "", seconds: 3,
	}, {}, 0, 1, make);
	const data = canvas.getContext("2d").getImageData(0, 0, w, h).data;
	let magenta = 0, cyan = 0, black = 0;
	for (let i = 0; i < data.length; i += 16) {
		const r = data[i], g = data[i + 1], b = data[i + 2];
		if (r + g + b < 36) black++;
		if (r > 150 && b > 110 && g < 130) magenta++;
		if (g > 150 && b > 150 && r < 150) cyan++;
	}
	expect(black).toBeGreaterThan(2000);
	expect(magenta).toBeGreaterThan(15);
	expect(cyan).toBeGreaterThan(8);
});

test("a look inside the ghost changes the frame", () => {
	registerCardFonts();
	const paint = (inner: "none" | "color-peel") => {
		const canvas = createCanvas(320, 400);
		paintCard(canvas as unknown as CardCanvas, {
			id: "g", text: "Some things stay unsaid.", subtitle: "", handle: "@el_chapo_GB",
			preset: "holographic-ghost", inner, scene: "aurora", notes: "", seconds: 3,
		}, {}, 3, 12, make);
		return signature(canvas.getContext("2d").getImageData(0, 0, 320, 400).data, 320, 400);
	};
	expect(paint("none")).not.toBe(paint("color-peel"));
}, 60_000);

test("glyph-card writes a folder of stills and a loop", async () => {
	const out = mkdtempSync(join(tmpdir(), "glyph-card-"));
	const proc = Bun.spawn(["bun", "scripts/glyph-card.ts", "--text", "I never sent it.", "--preset", "Color Peel", "--id", "one", "--notes", "keep", "--out", out, "--scale", "0.25"], { stdout: "pipe", stderr: "pipe" });
	const code = await proc.exited;
	const err = await new Response(proc.stderr).text();
	expect(code, err).toBe(0);
	const files = readdirSync(join(out, "one"));
	expect(files.some((f) => f.endsWith(".png"))).toBe(true);
	expect(files).toContain("loop.gif");
	expect(files).toContain("loop.mp4");
	expect(files).toContain("notes.txt");
	expect(readFileSync(join(out, "one", "loop.gif")).subarray(0, 6).toString()).toBe("GIF89a");
	expect(readFileSync(join(out, "one", "loop.mp4")).subarray(4, 8).toString()).toBe("ftyp");
	expect(readFileSync(join(out, "one", "notes.txt"), "utf8")).toContain("keep");
}, 60_000);

test("None and a zero look intensity match, and a brighter photo is brighter", () => {
	registerCardFonts();
	const paint = (preset: "none" | "color-peel", lookAmount: number, brightness = 1) => {
		const canvas = createCanvas(180, 220);
		const bg = createCanvas(40, 40);
		bg.getContext("2d").fillStyle = "#204060";
		bg.getContext("2d").fillRect(0, 0, 40, 40);
		paintCard(canvas as unknown as CardCanvas, {
			id: "n", text: "Say it.", subtitle: "", handle: "", preset, inner: "none", scene: "dusk", notes: "", seconds: 3,
			lookAmount, bgBrightness: brightness, bgOpacity: 1,
		}, { background: bg as unknown as { width: number; height: number } }, 2, 8, make);
		return canvas.getContext("2d").getImageData(0, 0, 180, 220).data;
	};
	const none = paint("none", 1);
	const off = paint("color-peel", 0);
	expect(signature(none, 180, 220)).toBe(signature(off, 180, 220));
	const dim = paint("none", 1, 0.3);
	const bright = paint("none", 1, 1.8);
	const mean = (data: Uint8ClampedArray) => {
		let s = 0;
		let n = 0;
		for (let i = 0; i < data.length; i += 16) { s += data[i] + data[i + 1] + data[i + 2]; n++; }
		return s / n;
	};
	expect(mean(bright)).toBeGreaterThan(mean(dim) + 15);
});

test("a small share gif is 480 wide and under 2 MB", async () => {
	const out = mkdtempSync(join(tmpdir(), "glyph-card-small-"));
	const proc = Bun.spawn([
		"bun", "scripts/glyph-card.ts", "--text", "I never sent it.", "--preset", "Color Peel",
		"--id", "share", "--out", out, "--size", "small", "--seconds", "2", "--no-mp4", "--no-png",
	], { stdout: "pipe", stderr: "pipe" });
	const code = await proc.exited;
	const err = await new Response(proc.stderr).text();
	expect(code, err).toBe(0);
	const gif = readFileSync(join(out, "share", "loop-small.gif"));
	expect(gif.subarray(0, 6).toString()).toBe("GIF89a");
	expect(gif.readUInt16LE(6)).toBe(480);
	expect(gif.readUInt16LE(8)).toBe(600);
	expect(gif.byteLength).toBeLessThanOrEqual(2_000_000);
	expect(readdirSync(join(out, "share"))).not.toContain("loop.gif");
}, 120_000);

test("a full portrait still is 1080 by 1350", () => {
	registerCardFonts();
	const canvas = createCanvas(1080, 1350);
	paintCard(canvas as unknown as CardCanvas, {
		id: "full", text: "Some things stay unsaid on purpose.", subtitle: "", handle: "@el_chapo_GB",
		preset: "color-peel", inner: "none", scene: "dusk", notes: "", seconds: 3,
	}, {}, 0, 1, make);
	expect(canvas.width).toBe(1080);
	expect(canvas.height).toBe(1350);
	const png = canvas.toBuffer("image/png");
	expect(png[0]).toBe(0x89);
	expect(png.byteLength).toBeGreaterThan(20_000);
}, 60_000);
