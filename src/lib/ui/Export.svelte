<script lang="ts">
	import { app, persist } from "../state.svelte";
	import { exportPng, exportSvg, exportTxt, exportGif, exportVideo, sendToMosh, videoType } from "../exporters";
	import { uiSound } from "../sound/ui-sound";

	let busy = $state("");
	let pct = $state(0);
	let note = $state("");
	let sent = $state("");
	let custom = $state(app.exportWidth);
	const video = videoType();
	const SIZES = [512, 1080, 2160];

	async function run(label: string, fn: () => Promise<unknown> | unknown) {
		if (busy) return;
		busy = label; pct = 0; note = ""; sent = "";
		persist();
		uiSound.play("build");
		try {
			await fn();
			note = `${label}: saved to your Downloads.`;
			uiSound.play("done");
		} catch (e) {
			note = `${label} didn't work: ${(e as Error).message}`;
			uiSound.play("error");
		} finally { busy = ""; }
	}
	const prog = (d: number, n: number) => (pct = Math.round((d / n) * 100));
	async function mosh() {
		if (busy) return;
		busy = "Send"; note = ""; sent = "";
		try { sent = await sendToMosh(app.exportWidth); uiSound.play("done"); }
		catch (e) { note = `Couldn't send it: ${(e as Error).message}`; uiSound.play("error"); }
		finally { busy = ""; }
	}
</script>

<div class="wrap">
	<div class="card">
		<h3>Size (width in pixels)</h3>
		{#each SIZES as s}<button class:on={app.exportWidth === s} onclick={() => (app.exportWidth = s)}>{s}</button>{/each}
		<input type="number" min="128" max="8000" bind:value={custom} style="width:90px" /><button onclick={() => (app.exportWidth = Math.max(128, Math.min(8000, custom)))}>Use</button>
		<small>The art is redrawn at this size, never stretched, so it stays sharp.</small>
	</div>
	<div class="grid">
		<div class="card fmt"><b>PNG</b><span>Still picture</span><button onclick={() => run("PNG", () => exportPng(app.exportWidth, false))}>Export</button></div>
		<div class="card fmt"><b>See-through PNG</b><span>For stickers and overlays</span><button class="primary" onclick={() => run("See-through PNG", () => exportPng(app.exportWidth, true))}>Export</button></div>
		<div class="card fmt"><b>GIF</b><span>Animated loop (Animate tab)</span><label><input type="checkbox" bind:checked={app.transparent} /> see-through</label><button onclick={() => run("GIF", () => exportGif(Math.min(app.exportWidth, 1080), app.transparent, prog))} data-proof="gif">Export</button></div>
		<div class="card fmt"><b>{video ? video.ext.toUpperCase() : "Video"}</b><span>{video ? "Animated, smaller than GIF. Records in real time (3 loops)." : "This browser can't record video. Try Chrome."}</span><button disabled={!video} onclick={() => run("Video", () => exportVideo(app.exportWidth, 3, prog))}>Export</button></div>
		<div class="card fmt"><b>SVG</b><span>Real text, sharp at any size</span><button onclick={() => run("SVG", () => exportSvg(app.exportWidth, app.transparent))}>Export</button></div>
		<div class="card fmt"><b>Text (.txt)</b><span>Copy and paste art</span><button onclick={() => run("Text", () => exportTxt())}>Export</button></div>
		<div class="card fmt mosh"><b>→ redactedMosh</b><span>Saves a see-through sticker to Moshes/stickers in your home folder and copies it</span><button class="primary" onclick={mosh} data-proof="send">Send</button></div>
	</div>
	{#if busy}<div class="card"><b>{busy}…</b> {pct ? `${pct}%` : ""}<div class="bar"><i style="width:{pct}%"></i></div></div>{/if}
	{#if note}<div class="card">{note}</div>{/if}
	{#if sent}
		<div class="card ok-card" data-proof="sent"><b class="good">✓ Sent to redactedMosh.</b> Saved as <code>{sent}</code> and copied to your clipboard. In redactedMosh, add it as a logo or image from that folder, or paste it.</div>
	{/if}
</div>

<style>
	.wrap{max-width:1100px}
	.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
	.fmt{display:flex;flex-direction:column;gap:6px;min-height:130px}.fmt b{font-size:17px}.fmt span{opacity:.7;font-size:13px;flex:1}
	.mosh{border-color:var(--accent)}.ok-card{border-color:var(--good)}small{opacity:.7;display:block;margin-top:6px}
	.bar{height:6px;background:#222;border-radius:3px;margin-top:6px}.bar i{display:block;height:100%;background:var(--accent);border-radius:3px}
	code{font-size:12px}
</style>
