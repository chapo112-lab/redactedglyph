<script lang="ts">
	import { PRESETS, SCENES, cardCopy, clampBrightness, clampLook, clampOpacity, clampSeconds, type GifSizeId, type InnerId, type PresetId, type ResolvedCard, type SceneId } from "../../../packages/codeart-core/cards/presets";
	import { OVERLAYS, resolveOverlays, type OverlayId, type OverlaySetting } from "../../../packages/codeart-core/cards/overlays";
	import { paintCard, frameCountFor, type Bitmap, type CardCanvas } from "../../../packages/codeart-core/cards/paint";
	import { CARD_FPS } from "../../../packages/codeart-core/cards/presets";
	import { cardVideoLabel, exportCardGif, exportCardPng, exportCardVideo, fontsReady, loadImageFile, makeCanvas } from "../cards/browser";
	import { uiSound } from "../sound/ui-sound";

	const SAVE = "redactedglyph.cards.v2";
	function saved() {
		try {
			const next = localStorage.getItem(SAVE);
			if (next) return JSON.parse(next);
			return JSON.parse(localStorage.getItem("redactedglyph.cards.v1") || "{}");
		} catch { return {}; }
	}
	const s0 = saved();
	function knownPreset(v: unknown): PresetId {
		return PRESETS.some((p) => p.id === v) ? (v as PresetId) : "holographic-ghost";
	}
	function knownInner(v: unknown): InnerId {
		if (v === "none" || v == null || v === "") return "none";
		const hit = PRESETS.find((p) => p.id === v && p.id !== "holographic-ghost" && p.id !== "none");
		return (hit?.id as InnerId) ?? "none";
	}

	let text = $state((s0.text as string) || "I rehearsed the apology and never sent it.");
	let subtitle = $state((s0.subtitle as string) || "");
	let handle = $state((s0.handle as string) || "@el_chapo_GB");
	let showLink = $state(localStorage.getItem("glyph.showUnsaidLink") === "1");
	let customLink = $state(localStorage.getItem("glyph.customUnsaidLink") ?? "");
	type Fmt = "png-portrait" | "png-square" | "gif-full" | "gif-small" | "gif-both" | "video";
	let fmt = $state<Fmt>((localStorage.getItem("glyph.exportFormat") as Fmt) || "png-portrait");
	let preset = $state<PresetId>(knownPreset(s0.preset));
	let inner = $state<InnerId>(knownInner(s0.inner));
	let scene = $state<SceneId>((s0.scene as SceneId) || "dusk");
	let seconds = $state(clampSeconds(s0.seconds as number));
	let lookAmount = $state(clampLook(s0.lookAmount as number));
	let bgBrightness = $state(clampBrightness(s0.bgBrightness as number));
	let bgOpacity = $state(clampOpacity(s0.bgOpacity as number));
	let overlays = $state<OverlaySetting[]>(resolveOverlays(s0.overlays));
	let gifSize = $state<GifSizeId>(s0.gifSize === "small" || s0.gifSize === "both" ? s0.gifSize : "full");
	let shape = $state<"portrait" | "square">("portrait");
	let background = $state<Bitmap | null>(null);
	let logo = $state<Bitmap | null>(null);
	let bgName = $state("");
	let logoName = $state("");
	let busy = $state("");
	let pct = $state(0);
	let note = $state("");
	let frame = $state(0);
	let canvas: HTMLCanvasElement | undefined = $state();
	const looks = [PRESETS.find((p) => p.id === "none")!, ...PRESETS.filter((p) => p.id !== "none")];
	const inners = PRESETS.filter((p) => p.id !== "holographic-ghost" && p.id !== "none");
	const video = cardVideoLabel();
	const overlayLabel = (id: OverlayId) => OVERLAYS.find((o) => o.id === id)?.short ?? id;

	function job(): ResolvedCard {
		return {
			id: "card",
			text: text.replace(/\s+/g, " ").trim() || "Write the thing you haven't said.",
			subtitle: subtitle.trim(),
			handle: handle.trim(),
			showLink,
			customLink: customLink.trim(),
			preset,
			inner: preset === "holographic-ghost" ? inner : "none",
			scene,
			notes: "",
			seconds,
			lookAmount,
			bgBrightness,
			bgOpacity,
			overlays,
			gifSize,
		};
	}
	const assets = () => ({ background, logo });
	const copy = $derived(cardCopy(job()));

	$effect(() => {
		localStorage.setItem("glyph.showUnsaidLink", showLink ? "1" : "0");
		localStorage.setItem("glyph.customUnsaidLink", customLink);
		localStorage.setItem("glyph.exportFormat", fmt);
	});

	$effect(() => {
		localStorage.setItem(SAVE, JSON.stringify({ text, subtitle, handle, preset, inner, scene, seconds, lookAmount, bgBrightness, bgOpacity, overlays, gifSize }));
	});

	$effect(() => {
		const n = frameCountFor(seconds, CARD_FPS);
		let f = 0;
		const id = setInterval(() => { f = (f + 1) % n; frame = f; }, 1000 / CARD_FPS);
		return () => clearInterval(id);
	});

	$effect(() => {
		const card = job();
		const shot = assets();
		const f = frame;
		const which = shape;
		if (!canvas) return;
		let stop = false;
		void fontsReady().then(() => {
			if (stop || !canvas) return;
			const width = 432;
			const height = which === "square" ? 432 : 540;
			canvas.width = width;
			canvas.height = height;
			paintCard(canvas as unknown as CardCanvas, card, shot, f, frameCountFor(card.seconds, CARD_FPS), makeCanvas);
		});
		return () => { stop = true; };
	});

	async function takeBg(file: File | undefined) {
		if (!file) return;
		try { background = await loadImageFile(file); bgName = file.name; note = ""; uiSound.play("fill"); }
		catch (e) { note = (e as Error).message; uiSound.play("error"); }
	}
	async function takeLogo(file: File | undefined) {
		if (!file) return;
		try { logo = await loadImageFile(file); logoName = file.name; note = ""; uiSound.play("fill"); }
		catch (e) { note = (e as Error).message; uiSound.play("error"); }
	}
	function pick(id: PresetId) {
		preset = id;
		uiSound.play("select");
	}
	function overlayOn(id: OverlayId) {
		return overlays.some((o) => o.id === id);
	}
	function toggleOverlay(id: OverlayId) {
		if (overlayOn(id)) overlays = overlays.filter((o) => o.id !== id);
		else overlays = [...overlays, { id, amount: OVERLAYS.find((o) => o.id === id)?.def ?? 0.4 }];
		uiSound.play("select");
	}
	function setOverlayAmount(id: OverlayId, amount: number) {
		overlays = overlays.map((o) => (o.id === id ? { id, amount } : o));
	}
	async function run(label: string, fn: () => Promise<void>) {
		if (busy) return;
		busy = label; pct = 0; note = "";
		uiSound.play("build");
		try { await fn(); note = `${label} saved to your Downloads.`; uiSound.play("done"); }
		catch (e) { note = (e as Error).message; uiSound.play("error"); }
		finally { busy = ""; }
	}
	const prog = (d: number, n: number) => (pct = Math.round((d / n) * 100));
	function exportAs(f: Fmt) {
		fmt = f;
		if (f === "png-portrait") return run("Portrait PNG", () => exportCardPng(job(), assets(), "portrait"));
		if (f === "png-square") return run("Square PNG", () => exportCardPng(job(), assets(), "square"));
		if (f === "video") return run(video === "mp4" ? "MP4" : "Video", () => exportCardVideo(job(), assets(), prog));
		const size = f === "gif-small" ? "small" : f === "gif-both" ? "both" : "full";
		gifSize = size;
		return run(size === "both" ? "Both GIFs" : size === "small" ? "Small GIF" : "GIF", () => exportCardGif(job(), assets(), prog, size));
	}

	let batchFile: File | null = $state(null);
	let outDir = $state("");
	async function renderBatch() {
		if (!batchFile || busy) return;
		busy = "Batch"; pct = 0; note = "";
		uiSound.play("build");
		try {
			const textBody = await batchFile.text();
			const kind = batchFile.name.toLowerCase().endsWith(".csv") ? "csv" : "json";
			const res = await fetch("/api/cards/batch", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ text: textBody, kind, out: outDir.trim() || undefined }),
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Batch didn't run");
			const warn = data.warnings?.length ? ` ${data.warnings.length} warning${data.warnings.length === 1 ? "" : "s"}.` : "";
			note = `Saved ${data.made.length} card${data.made.length === 1 ? "" : "s"} in ${data.out}.${warn}`;
			uiSound.play("done");
		} catch (e) {
			note = (e as Error).message;
			uiSound.play("error");
		} finally { busy = ""; }
	}
</script>

<div class="wrap">
	<aside>
		<div class="card">
			<h3>Confession</h3>
			<textarea rows="4" bind:value={text} aria-label="Confession" data-proof="card-text" placeholder="The thing you haven't said"></textarea>
			<label>Subtitle <input bind:value={subtitle} placeholder="optional" data-proof="card-sub" /></label>
			<label>Handle <input bind:value={handle} placeholder="@el_chapo_GB" data-proof="card-handle" /></label>
			<label class="row"><input type="checkbox" bind:checked={showLink} data-proof="card-show-link" /> Show my Unsaid link</label>
			<label>Custom Unsaid link <input bind:value={customLink} placeholder="unsaid.fyi/their_name (optional)" data-proof="card-custom-link" /></label>
			<small>{copy.link ? `The card carries ${copy.link}` : "No Unsaid link on this card."}{!showLink ? " Your link and @el_chapo_GB are left off." : ""}</small>
		</div>
		<div class="card">
			<h3>Picture</h3>
			<label>Scene
				<select bind:value={scene} data-proof="card-scene">
					{#each SCENES as sc}<option value={sc.id}>{sc.label}</option>{/each}
				</select>
			</label>
			<label class="file">Background image
				<input type="file" accept="image/*,.svg" onchange={(e) => takeBg((e.currentTarget as HTMLInputElement).files?.[0])} />
			</label>
			{#if bgName}<small>{bgName} <button onclick={() => { background = null; bgName = ""; }}>Clear</button></small>{/if}
			<label>Brightness {bgBrightness.toFixed(2)}
				<input type="range" min="0" max="2" step="0.02" bind:value={bgBrightness} data-proof="card-brightness" />
			</label>
			<label>Photo opacity {bgOpacity.toFixed(2)}
				<input type="range" min="0" max="1" step="0.02" bind:value={bgOpacity} data-proof="card-bg-opacity" />
			</label>
			<small>Raise brightness when a background photo looks too dim. Opacity lets the scene show through.</small>
			<label class="file">Logo
				<input type="file" accept="image/*,.svg" data-proof="card-logo" onchange={(e) => takeLogo((e.currentTarget as HTMLInputElement).files?.[0])} />
			</label>
			{#if logoName}<small>{logoName} <button onclick={() => { logo = null; logoName = ""; }}>Clear</button></small>{/if}
		</div>
		<div class="card">
			<h3>Look</h3>
			<div class="looks">
				{#each looks as p}
					<button class:on={preset === p.id} class:key={p.id === "holographic-ghost"} onclick={() => pick(p.id)} data-preset={p.id}>{p.label}</button>
				{/each}
			</div>
			<small>{PRESETS.find((p) => p.id === preset)?.blurb}</small>
			{#if preset !== "none"}
				<label>Look intensity {lookAmount.toFixed(2)}
					<input type="range" min="0" max="1" step="0.02" bind:value={lookAmount} data-proof="card-look-amount" />
				</label>
			{/if}
			{#if preset === "holographic-ghost"}
				<label>Inside the ghost
					<select bind:value={inner} data-proof="card-inner">
						<option value="none">None — just the ghost</option>
						{#each inners as p}<option value={p.id}>{p.label}</option>{/each}
					</select>
				</label>
			{/if}
		</div>
		<div class="card">
			<h3>Overlays</h3>
			<div class="looks">
				{#each OVERLAYS as o}
					<button class:on={overlayOn(o.id)} title={o.blurb} onclick={() => toggleOverlay(o.id)} data-overlay={o.id}>{o.short}</button>
				{/each}
			</div>
			{#each overlays as o}
				<label>{overlayLabel(o.id)} {o.amount.toFixed(2)}
					<input type="range" min="0.05" max="1" step="0.01" value={o.amount} oninput={(e) => setOverlayAmount(o.id, Number((e.currentTarget as HTMLInputElement).value))} />
				</label>
			{/each}
			<small>Stack any of these. Static and Paper sit with the thinner ones. Each slider is that overlay only.</small>
		</div>
		<div class="card">
			<h3>Loop</h3>
			<div class="seg">
				{#each [2, 3, 4] as sec}
					<button class:on={seconds === sec} onclick={() => (seconds = sec)}>{sec}s</button>
				{/each}
			</div>
			<small>MP4 loops the portrait card at 1080×1350. GIF can be full, small, or both.</small>
		</div>
		<div class="card">
			<h3>Save this card</h3>
			<label>Format
				<select bind:value={fmt} data-proof="card-format">
					<option value="png-portrait">PNG 1080×1350</option>
					<option value="png-square">PNG 1080×1080</option>
					<option value="gif-full">GIF full (1080×1350)</option>
					<option value="gif-small">GIF small (480×600, under 2 MB)</option>
					<option value="gif-both">GIF both sizes</option>
					<option value="video">{video === "mp4" ? "MP4" : "WebM"} loop</option>
				</select>
			</label>
			<button class="primary" onclick={() => exportAs(fmt)} disabled={!!busy} data-proof="card-export">{busy ? `${busy}… ${pct ? pct + "%" : ""}` : "⬇ Export"}</button>
			<div class="seg">
				<button onclick={() => exportAs("png-portrait")} disabled={!!busy} data-proof="card-png-portrait">PNG</button>
				<button onclick={() => exportAs("png-square")} disabled={!!busy} data-proof="card-png-square">PNG square</button>
				<button onclick={() => exportAs("gif-full")} disabled={!!busy} data-proof="card-gif">GIF</button>
				<button onclick={() => exportAs("gif-small")} disabled={!!busy} data-proof="card-gif-small">Small GIF</button>
				<button onclick={() => exportAs("gif-both")} disabled={!!busy} data-proof="card-gif-both">Both GIFs</button>
				<button onclick={() => exportAs("video")} disabled={!!busy} data-proof="card-video">{video === "mp4" ? "MP4" : video ? "WebM" : "Video"}</button>
			</div>
			<small>Each button saves straight to Downloads. GIFs take a few seconds; watch the progress on the Export button.</small>
			{#if busy}<div class="bar"><i style="width:{pct}%"></i></div>{/if}
			{#if note}<small data-proof="card-save-note">{note}</small>{/if}
		</div>
		<div class="card">
			<h3>Batch</h3>
			<label class="file">JSON or CSV
				<input type="file" accept=".json,.csv,application/json,text/csv" data-proof="card-batch-file" onchange={(e) => (batchFile = (e.currentTarget as HTMLInputElement).files?.[0] ?? null)} />
			</label>
			{#if batchFile}<small>{batchFile.name}</small>{/if}
			<label>Folder on this computer <input bind:value={outDir} placeholder="~/Unsaid/cards" data-proof="card-out" /></label>
			<button class="primary" onclick={renderBatch} disabled={!batchFile || !!busy} data-proof="card-batch">Render batch</button>
			<small>Each card lands in its own folder, named by id. Headless: <code>glyph-card --in requests.json --out dir --size both</code></small>
		</div>
		{#if busy}<div class="card"><b>{busy}…</b> {pct ? `${pct}%` : ""}<div class="bar"><i style="width:{pct}%"></i></div></div>{/if}
		{#if note}<div class="card" data-proof="card-note">{note}</div>{/if}
	</aside>
	<section class="stage">
		<div class="views">
			<canvas bind:this={canvas} data-proof="card-preview"></canvas>
		</div>
		<div class="bar">
			<button class:on={shape === "portrait"} onclick={() => (shape = "portrait")}>Portrait</button>
			<button class:on={shape === "square"} onclick={() => (shape = "square")}>Square</button>
			<span class="note">{PRESETS.find((p) => p.id === preset)?.label} · preview is smaller than the export</span>
		</div>
	</section>
</div>

<style>
	.wrap{display:flex;gap:12px;height:calc(100vh - 70px)}
	aside{width:340px;flex:none;overflow:auto}
	textarea,select,label input{width:100%}
	label input[type=range]{display:block}
	textarea{resize:vertical}
	.looks,.seg{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}
	.looks button,.seg button{font-size:12px;padding:4px 7px}
	.key{border-color:#c9a6ff}
	.key.on{background:linear-gradient(90deg,#5a3d8a,#2b5cff)}
	.stage{flex:1;display:flex;flex-direction:column;min-width:0}
	.views{flex:1;min-height:0;display:flex}
	canvas{flex:1;min-width:0;height:100%;width:100%;object-fit:contain;background:#05060a;border-radius:10px}
	.bar{display:flex;gap:6px;align-items:center;padding-top:8px;flex-wrap:wrap}
	.note{opacity:.7;font-size:12px}
	small{display:block;margin-top:6px;opacity:.7}
	.file{font-size:12px;color:var(--dim)}
	.card .bar{height:6px;background:#222;border-radius:3px;margin-top:6px}
	.card .bar i{display:block;height:100%;background:var(--accent);border-radius:3px}
	code{font-size:11px}
	button:disabled{opacity:.45;cursor:default}
</style>
