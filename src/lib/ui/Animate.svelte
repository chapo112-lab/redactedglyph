<script lang="ts">
	import { app, build, persist } from "../state.svelte";
	import { drawFrame } from "../frames";
	import { frameCount, beatsPerLoop } from "../../../packages/codeart-core/animate";

	let canvas: HTMLCanvasElement;
	let playing = $state(true);
	let frame = 0;

	$effect(() => {
		JSON.stringify([app.anim, app.grid, app.color, app.render, app.charset, app.customChars, app.logo, app.fix, app.transparent]);
		const b = build();
		if (!b || !canvas) return;
		persist();
		let raf = 0, last = 0;
		const tick = (now: number) => {
			raf = requestAnimationFrame(tick);
			if (!playing || now - last < 1000 / app.anim.fps) return;
			last = now;
			frame = (frame + 1) % frameCount(app.anim);
			drawFrame(canvas, b, frame, app.transparent);
		};
		drawFrame(canvas, b, frame % frameCount(app.anim), app.transparent);
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});
</script>

<div class="wrap">
	<aside>
		<div class="card">
			<h3>Motion</h3>
			<label><input type="checkbox" bind:checked={app.anim.scroll} data-proof="scroll" /> Colors travel (rainbow / palette scroll)</label>
			<label>Character shimmer {Math.round(app.anim.shimmer * 100)}%<input type="range" min="0" max="1" step="0.05" bind:value={app.anim.shimmer} /></label>
			<label>Glitch flicker {Math.round(app.anim.glitch * 100)}%<input type="range" min="0" max="1" step="0.05" bind:value={app.anim.glitch} data-proof="glitch" /></label>
			<label><input type="checkbox" bind:checked={app.anim.pulse} data-proof="pulse" /> Pulse the glow to the beat</label>
			{#if app.anim.pulse}
				<label>BPM <input type="number" min="40" max="220" bind:value={app.anim.bpm} style="width:80px" /></label>
				<small>{beatsPerLoop(app.anim)} beats per loop, so it repeats cleanly.</small>
			{/if}
		</div>
		<div class="card">
			<h3>Loop</h3>
			<label>Length {app.anim.seconds}s<input type="range" min="0.5" max="8" step="0.5" bind:value={app.anim.seconds} /></label>
			<label>Frames per second {app.anim.fps}<input type="range" min="8" max="30" bind:value={app.anim.fps} /></label>
			<small>{frameCount(app.anim)} frames. Shorter loops and fewer frames make smaller GIFs.</small>
		</div>
		<button onclick={() => (playing = !playing)}>{playing ? "Pause" : "Play"}</button>
	</aside>
	<section class:clear={app.transparent}><canvas bind:this={canvas} data-proof="anim"></canvas></section>
</div>

<style>
	.wrap{display:flex;gap:12px;height:calc(100vh - 70px)}aside{width:300px;flex:none;overflow:auto}
	section{flex:1;min-width:0;display:flex}canvas{flex:1;width:100%;height:100%;object-fit:contain;background:#05060a;border-radius:10px}
	.clear canvas{background:repeating-conic-gradient(#222 0 25%,#333 0 50%) 0 0/20px 20px}
	label input[type=range]{width:100%}small{opacity:.7;display:block}
</style>
