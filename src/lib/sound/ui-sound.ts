/** UI cues. A Web Audio synth — no samples — so nothing here can leak into an export.
 * The song and the preview use their own audio graph. This context only feeds the
 * speakers, and it ducks the optional bed the moment the song or preview plays.
 * Settings persist in localStorage. Ported from Kevin's trading-desk sound set. */

export const SOUND_KEY = "redactedglyph.ui-sound.v1";

export const CUE_NAMES = [
	"nav",
	"select",
	"snap",
	"fill",
	"undo",
	"build",
	"done",
	"error",
] as const;

export type CueName = (typeof CUE_NAMES)[number];

export interface CueSpec {
	label: string;
	desc: string;
	vol: number;
	variants: [string, string, string];
}

export const CUES: Record<CueName, CueSpec> = {
	nav: {
		label: "Navigation",
		desc: "tabs and panel clicks",
		vol: 0.45,
		variants: ["Soft click", "Wood tap", "Glass tick"],
	},
	select: {
		label: "Select",
		desc: "a clip or picture is picked",
		vol: 0.32,
		variants: ["Soft click", "Wood tap", "Glass tick"],
	},
	snap: {
		label: "Snap",
		desc: "a clip lands on a beat",
		vol: 0.28,
		variants: ["Wood tap", "Soft click", "Glass tick"],
	},
	fill: {
		label: "Swap / fill",
		desc: "a picture lands or a row fills",
		vol: 0.7,
		variants: ["Bright tick", "Bell ping", "Coin"],
	},
	undo: {
		label: "Delete / undo",
		desc: "something leaves or steps back",
		vol: 0.25,
		variants: ["Muted pluck", "Low tone", "Soft thud"],
	},
	build: {
		label: "Build start",
		desc: "an export or recording begins",
		vol: 0.4,
		variants: ["Soft rise", "Low tick", "Glass up"],
	},
	done: {
		label: "Build done",
		desc: "the export finished",
		vol: 0.75,
		variants: ["Chime chord", "Pentatonic run", "Flourish"],
	},
	error: {
		label: "Error",
		desc: "something failed",
		vol: 0.55,
		variants: ["Double alert", "Low buzz", "Descending"],
	},
};

export interface CueSetting {
	vol: number;
	v: number;
}

export interface SoundSettings {
	mute: boolean;
	master: number;
	ambience: boolean;
	ambienceLevel: number;
	ev: Record<CueName, CueSetting>;
}

export function freshSettings(): SoundSettings {
	const ev = {} as Record<CueName, CueSetting>;
	for (const name of CUE_NAMES) ev[name] = { vol: CUES[name].vol, v: 0 };
	ev.fill.v = 1;
	return {
		mute: false,
		master: 0.7,
		ambience: false,
		ambienceLevel: 0.35,
		ev,
	};
}

export function mergeSettings(raw: unknown): SoundSettings {
	const base = freshSettings();
	if (!raw || typeof raw !== "object") return base;
	const row = raw as Partial<SoundSettings> & { ev?: Record<string, unknown> };
	if (typeof row.mute === "boolean") base.mute = row.mute;
	if (typeof row.master === "number" && Number.isFinite(row.master)) {
		base.master = clamp01(row.master);
	}
	if (typeof row.ambience === "boolean") base.ambience = row.ambience;
	if (
		typeof row.ambienceLevel === "number" &&
		Number.isFinite(row.ambienceLevel)
	) {
		base.ambienceLevel = clamp01(row.ambienceLevel);
	}
	if (row.ev && typeof row.ev === "object") {
		for (const name of CUE_NAMES) {
			const saved = row.ev[name];
			if (!saved || typeof saved !== "object") continue;
			const cue = saved as Partial<CueSetting>;
			if (typeof cue.vol === "number" && Number.isFinite(cue.vol)) {
				base.ev[name].vol = clamp01(cue.vol);
			}
			if (typeof cue.v === "number" && cue.v >= 0 && cue.v <= 2) {
				base.ev[name].v = Math.round(cue.v);
			}
		}
	}
	return base;
}

/** How soon the same cue may sound again. A preview (explicit variant) is never held. */
export function cueGap(name: CueName): number {
	if (name === "undo") return 280;
	if (name === "error") return 700;
	if (name === "snap" || name === "select" || name === "nav") return 140;
	return 250;
}

export function allowCue(
	last: number | undefined,
	now: number,
	name: CueName,
	variant: number | null,
): boolean {
	if (variant !== null) return true;
	if (last === undefined) return true;
	return now - last >= cueGap(name);
}

function clamp01(value: number): number {
	return Math.min(1, Math.max(0, value));
}

type Patch = (time: number, out: GainNode) => void;

function note(midi: number): number {
	return 440 * Math.pow(2, (midi - 69) / 12);
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bedGain: GainNode | null = null;
let bedNodes: AudioNode[] = [];
let performanceOn = false;
const lastPlayed: Partial<Record<CueName, number>> = {};
const settings = loadSettings();

function loadSettings(): SoundSettings {
	try {
		if (typeof localStorage === "undefined") return freshSettings();
		return mergeSettings(JSON.parse(localStorage.getItem(SOUND_KEY) || "null"));
	} catch {
		return freshSettings();
	}
}

function saveSettings(): void {
	try {
		localStorage.setItem(SOUND_KEY, JSON.stringify(settings));
	} catch {
		// Private browsing can refuse the write.
	}
}

function audio(): AudioContext | null {
	if (typeof window === "undefined") return null;
	if (!ctx) {
		const Ctor =
			window.AudioContext ||
			(window as Window & { webkitAudioContext?: typeof AudioContext })
				.webkitAudioContext;
		if (!Ctor) return null;
		ctx = new Ctor();
		master = ctx.createGain();
		const comp = ctx.createDynamicsCompressor();
		comp.threshold.value = -18;
		comp.knee.value = 12;
		comp.ratio.value = 3;
		comp.attack.value = 0.003;
		comp.release.value = 0.12;
		master.connect(comp);
		comp.connect(ctx.destination);
	}
	if (ctx.state === "suspended") void ctx.resume().catch(() => {});
	if (master) master.gain.value = settings.mute ? 0 : settings.master;
	return ctx;
}

function tone(
	time: number,
	freq: number,
	dur: number,
	opts: {
		type?: OscillatorType;
		gain?: number;
		f2?: number | null;
		a?: number;
		q?: number | null;
		out: AudioNode;
	},
) {
	if (!ctx) return;
	const osc = ctx.createOscillator();
	const gain = ctx.createGain();
	osc.type = opts.type ?? "sine";
	osc.frequency.setValueAtTime(freq, time);
	if (opts.f2) osc.frequency.exponentialRampToValueAtTime(opts.f2, time + dur);
	const attack = opts.a ?? 0.004;
	gain.gain.setValueAtTime(0, time);
	gain.gain.linearRampToValueAtTime(opts.gain ?? 0.3, time + attack);
	gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
	let node: AudioNode = osc;
	if (opts.q) {
		const filter = ctx.createBiquadFilter();
		filter.type = "lowpass";
		filter.frequency.value = opts.q;
		osc.connect(filter);
		node = filter;
	}
	node.connect(gain);
	gain.connect(opts.out);
	osc.start(time);
	osc.stop(time + dur + 0.02);
}

function noise(
	time: number,
	dur: number,
	opts: { gain?: number; freq?: number; type?: BiquadFilterType },
	out: AudioNode,
) {
	if (!ctx) return;
	const buffer = ctx.createBuffer(
		1,
		Math.max(1, Math.floor(ctx.sampleRate * dur)),
		ctx.sampleRate,
	);
	const data = buffer.getChannelData(0);
	for (let i = 0; i < data.length; i++) {
		data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
	}
	const source = ctx.createBufferSource();
	const filter = ctx.createBiquadFilter();
	const gain = ctx.createGain();
	source.buffer = buffer;
	filter.type = opts.type ?? "bandpass";
	filter.frequency.value = opts.freq ?? 3000;
	filter.Q.value = 2;
	gain.gain.value = opts.gain ?? 0.2;
	source.connect(filter);
	filter.connect(gain);
	gain.connect(out);
	source.start(time);
}

const click: Patch[] = [
	(t, o) => {
		tone(t, 1850, 0.035, { type: "sine", gain: 0.35, out: o });
		noise(t, 0.012, { gain: 0.12, freq: 5200 }, o);
	},
	(t, o) => {
		tone(t, 620, 0.05, { type: "triangle", gain: 0.4, f2: 380, out: o });
		noise(t, 0.02, { gain: 0.18, freq: 1800 }, o);
	},
	(t, o) => {
		tone(t, 3520, 0.03, { type: "sine", gain: 0.22, out: o });
		tone(t + 0.012, 5274, 0.02, { gain: 0.1, out: o });
	},
];

const woodFirst: Patch[] = [click[1]!, click[0]!, click[2]!];

const fill: Patch[] = [
	(t, o) => {
		tone(t, note(91), 0.09, { type: "square", gain: 0.12, q: 6000, out: o });
		tone(t + 0.055, note(96), 0.16, { type: "sine", gain: 0.3, out: o });
	},
	(t, o) => {
		[1, 2.76, 5.4].forEach((multiple, i) =>
			tone(t, 1046 * multiple, 0.5 / (i + 1), {
				gain: 0.22 / (i + 1),
				out: o,
			}),
		);
	},
	(t, o) => {
		tone(t, note(88), 0.07, { type: "square", gain: 0.1, q: 5000, out: o });
		tone(t + 0.07, note(95), 0.28, { type: "square", gain: 0.1, q: 5000, out: o });
	},
];

const pluck: Patch[] = [
	(t, o) => tone(t, 262, 0.22, { type: "sawtooth", gain: 0.12, q: 900, out: o }),
	(t, o) => tone(t, 330, 0.16, { type: "triangle", gain: 0.3, f2: 300, out: o }),
	(t, o) => {
		tone(t, 140, 0.12, { type: "sine", gain: 0.5, f2: 90, out: o });
		noise(t, 0.03, { gain: 0.1, freq: 600, type: "lowpass" }, o);
	},
];

const build: Patch[] = [
	(t, o) => {
		tone(t, 392, 0.12, { type: "sine", gain: 0.22, f2: 523, out: o });
		tone(t + 0.08, 659, 0.16, { type: "triangle", gain: 0.16, out: o });
	},
	(t, o) => tone(t, 196, 0.14, { type: "sine", gain: 0.3, f2: 247, out: o }),
	(t, o) => {
		tone(t, 1318, 0.05, { type: "sine", gain: 0.16, out: o });
		tone(t + 0.06, 1760, 0.08, { type: "sine", gain: 0.12, out: o });
	},
];

const done: Patch[] = [
	(t, o) => {
		[72, 76, 79, 83].forEach((midi) =>
			tone(t, note(midi), 1.1, { type: "sine", gain: 0.12, a: 0.02, out: o }),
		);
		noise(t, 0.05, { gain: 0.08, freq: 8000 }, o);
	},
	(t, o) => {
		[72, 74, 76, 79, 81, 84, 86, 88].forEach((midi, i) =>
			tone(t + i * 0.045, note(midi), 0.2, { gain: 0.2, out: o }),
		);
	},
	(t, o) => {
		[72, 76, 79, 84].forEach((midi, i) =>
			tone(t + i * 0.075, note(midi), 0.32, { type: "triangle", gain: 0.25, out: o }),
		);
		tone(t + 0.3, note(88), 0.6, { gain: 0.18, out: o });
	},
];

const error: Patch[] = [
	(t, o) => {
		tone(t, 880, 0.09, { type: "square", gain: 0.14, q: 3000, out: o });
		tone(t + 0.13, 660, 0.14, { type: "square", gain: 0.14, q: 3000, out: o });
	},
	(t, o) => {
		tone(t, 110, 0.32, { type: "sawtooth", gain: 0.22, q: 700, out: o });
		tone(t, 116, 0.32, { type: "sawtooth", gain: 0.18, q: 700, out: o });
	},
	(t, o) => {
		[784, 622, 494].forEach((freq, i) =>
			tone(t + i * 0.09, freq, 0.11, { type: "triangle", gain: 0.3, out: o }),
		);
	},
];

const PATCHES: Record<CueName, Patch[]> = {
	nav: click,
	select: click,
	snap: woodFirst,
	fill,
	undo: pluck,
	build,
	done,
	error,
};

function applyMaster(): void {
	if (!master || !ctx) return;
	master.gain.value = settings.mute ? 0 : settings.master;
	applyBed();
}

function stopBed(): void {
	for (const node of bedNodes) {
		try {
			if ("stop" in node && typeof node.stop === "function") node.stop();
		} catch {
			// already stopped
		}
		try {
			node.disconnect();
		} catch {
			// already disconnected
		}
	}
	bedNodes = [];
	if (bedGain) {
		try {
			bedGain.disconnect();
		} catch {
			// already disconnected
		}
		bedGain = null;
	}
}

function applyBed(): void {
	if (!settings.ambience || settings.mute) {
		if (bedGain && ctx) {
			const now = ctx.currentTime;
			bedGain.gain.cancelScheduledValues(now);
			bedGain.gain.linearRampToValueAtTime(0, now + 0.08);
		}
		return;
	}
	const context = audio();
	if (!context || !master) return;
	if (!bedGain) startBed(context);
	if (!bedGain) return;
	const level = performanceOn ? 0 : settings.ambienceLevel * 0.22;
	const now = context.currentTime;
	bedGain.gain.cancelScheduledValues(now);
	bedGain.gain.linearRampToValueAtTime(level, now + (performanceOn ? 0.06 : 0.4));
}

function startBed(context: AudioContext): void {
	if (!master) return;
	const gain = context.createGain();
	gain.gain.value = 0;
	const filter = context.createBiquadFilter();
	filter.type = "lowpass";
	filter.frequency.value = 720;
	filter.Q.value = 0.4;
	filter.connect(gain);
	gain.connect(master);
	bedGain = gain;
	const freqs = [110, 164.81, 220.5, 329.63];
	for (let i = 0; i < freqs.length; i++) {
		const osc = context.createOscillator();
		osc.type = i % 2 === 0 ? "sine" : "triangle";
		osc.frequency.value = freqs[i]! * (1 + (i - 1.5) * 0.004);
		const voice = context.createGain();
		voice.gain.value = 0.045 / (i + 1);
		osc.connect(voice);
		voice.connect(filter);
		osc.start();
		bedNodes.push(osc, voice);
	}
	const seconds = 2;
	const buffer = context.createBuffer(
		1,
		Math.floor(context.sampleRate * seconds),
		context.sampleRate,
	);
	const data = buffer.getChannelData(0);
	let brown = 0;
	for (let i = 0; i < data.length; i++) {
		brown = brown * 0.98 + (Math.random() * 2 - 1) * 0.02;
		data[i] = brown;
	}
	const source = context.createBufferSource();
	source.buffer = buffer;
	source.loop = true;
	const air = context.createGain();
	air.gain.value = 0.35;
	const airFilter = context.createBiquadFilter();
	airFilter.type = "bandpass";
	airFilter.frequency.value = 420;
	airFilter.Q.value = 0.6;
	source.connect(airFilter);
	airFilter.connect(air);
	air.connect(filter);
	source.start();
	bedNodes.push(source, air, airFilter, filter);
}

function play(name: CueName, variant: number | null = null): void {
	const cue = settings.ev[name];
	if (!cue || settings.mute || !PATCHES[name]) return;
	const now = typeof performance !== "undefined" ? performance.now() : 0;
	if (!allowCue(lastPlayed[name], now, name, variant)) return;
	lastPlayed[name] = now;
	// Blue look: the buttery sample set (public/blue/sounds) plays this cue when it is on.
	// Still honors mute, master and the per-cue volume; errors stay on the synth.
	const blue = (globalThis as { __blueSound?: { on: boolean; play(c: string, v: number): boolean } }).__blueSound;
	if (blue?.on && blue.play(name, cue.vol * settings.master)) return;
	const context = audio();
	if (!context || !master) return;
	const voice = context.createGain();
	voice.gain.value = cue.vol;
	voice.connect(master);
	const index = variant ?? cue.v;
	const patch = PATCHES[name][index] ?? PATCHES[name][0];
	patch?.(context.currentTime + 0.01, voice);
}

if (typeof document !== "undefined") {
	document.addEventListener(
		"pointerdown",
		() => {
			audio();
		},
		{ once: true },
	);
}

export const uiSound = {
	CUES,
	get settings() {
		return settings;
	},
	play,
	setMaster(value: number) {
		settings.master = clamp01(+value);
		saveSettings();
		applyMaster();
	},
	setMute(mute: boolean) {
		settings.mute = !!mute;
		saveSettings();
		applyMaster();
	},
	setCue(name: CueName, variant: number) {
		const cue = settings.ev[name];
		if (!cue) return;
		cue.v = Math.min(2, Math.max(0, Math.round(variant)));
		saveSettings();
	},
	setCueVolume(name: CueName, volume: number) {
		const cue = settings.ev[name];
		if (!cue) return;
		cue.vol = clamp01(volume);
		saveSettings();
	},
	setAmbience(on: boolean) {
		settings.ambience = !!on;
		saveSettings();
		if (!settings.ambience) {
			applyBed();
			window.setTimeout(() => {
				if (!settings.ambience) stopBed();
			}, 160);
			return;
		}
		applyBed();
	},
	setAmbienceLevel(value: number) {
		settings.ambienceLevel = clamp01(+value);
		saveSettings();
		applyBed();
	},
	/** Silence the bed while a song, preview, or export is audible. */
	setPerformance(on: boolean) {
		performanceOn = !!on;
		applyBed();
	},
	/** The cue context, when one exists. Exports must never use this node. */
	context(): AudioContext | null {
		return ctx;
	},
};
