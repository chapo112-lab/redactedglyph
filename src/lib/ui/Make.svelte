<script lang="ts">
	import { app, persist, build, renderOpts, report } from "../state.svelte";
	import { loadFile, textSource } from "../source";
	import { LOOKS } from "../../../packages/codeart-core/looks";
	import { CHARSETS } from "../../../packages/codeart-core/charsets";
	import { renderArt } from "../../../packages/codeart-core/render";
	import { toText } from "../../../packages/codeart-core/grid";
	import { downloadBlob, canvasBlob, baseName } from "../download";
	import { uiSound } from "../sound/ui-sound";

	let canvas: HTMLCanvasElement;
	const rep = $derived(report());
	let note = $state("");
	let dragging = $state(false);
	let compare = $state(false);
	let fileInput: HTMLInputElement;

	$effect(() => {
		// Read everything that changes the art so the preview redraws live.
		JSON.stringify([app.grid, app.color, app.render, app.charset, app.customChars, app.transparent, app.logo, app.fix]);
		const src = app.source;
		const id = setTimeout(() => {
			void src;
			const b = build();
			if (!b || !canvas) return;
			renderArt(canvas, b.grid, b.chars, app.color, renderOpts(b, app.transparent));
			persist();
		}, 60);
		return () => clearTimeout(id);
	});

	async function takeFile(f: File | undefined) {
		if (!f) return;
		try {
			app.source = await loadFile(f);
			if (app.source.kind === "svg" || /logo/i.test(f.name)) { app.logo.on = true; app.transparent = true; }
			note = `Loaded ${f.name}`;
			uiSound.play("fill");
		} catch {
			note = `Couldn't open ${f.name}. Try a PNG, JPG, GIF, WebP or SVG.`;
			uiSound.play("error");
		}
	}
	function useText() { app.source = textSource(app.text); uiSound.play("fill"); }
	async function png(clear: boolean) {
		const b = build(); if (!b) return;
		const c = document.createElement("canvas");
		renderArt(c, b.grid, b.chars, app.color, renderOpts(b, clear));
		downloadBlob(await canvasBlob(c), `${baseName(app.source?.name ?? "glyph")}${clear ? "-clear" : ""}.png`);
		uiSound.play("done");
	}
	function txt() {
		const b = build(); if (!b) return;
		downloadBlob(new Blob([toText(b.chars) + "\n"], { type: "text/plain;charset=utf-8" }), `${baseName(app.source?.name ?? "glyph")}.txt`);
		uiSound.play("done");
	}
	async function copyText() {
		const b = build(); if (!b) return;
		await navigator.clipboard.writeText(toText(b.chars)).then(() => (note = "Copied the text art."), () => (note = "Your browser blocked copying; use Export .txt."));
	}
</script>

<div class="wrap">
	<aside>
		<div class="card">
			<h3>Source</h3>
			<input bind:this={fileInput} type="file" accept="image/*,.svg" hidden onchange={(e) => takeFile((e.currentTarget as HTMLInputElement).files?.[0])} />
			<button class="primary" onclick={() => fileInput.click()} data-proof="pick-file">Choose picture / logo / SVG</button>
			<div class="row"><input bind:value={app.text} aria-label="Words to turn into art" /><button onclick={useText}>Use words</button></div>
			<small>{app.source ? app.source.name : "Showing the demo picture"}</small>
		</div>
		<div class="card" data-proof="logo-card">
			<h3>Logo</h3>
			<label><input type="checkbox" bind:checked={app.logo.on} data-proof="logo-on" /> This is a logo</label>
			{#if app.logo.on}
				<label><input type="checkbox" bind:checked={app.logo.removeBg} /> Remove the background</label>
				{#if app.logo.removeBg}<label>How much counts as background {app.logo.tolerance}<input type="range" min="5" max="140" bind:value={app.logo.tolerance} /></label>{/if}
				<div class="seg">
					<button class:on={app.logo.mode === "fill"} onclick={() => (app.logo.mode = "fill")}>Fill the shape</button>
					<button class:on={app.logo.mode === "trace"} onclick={() => (app.logo.mode = "trace")}>Trace the outline</button>
					<button class:on={app.logo.mode === "both"} onclick={() => (app.logo.mode = "both")} data-proof="logo-both">Both</button>
				</div>
				{#if app.logo.mode !== "trace"}<label>Fill with a word (optional)<input bind:value={app.logo.word} placeholder="e.g. REDACTED" data-proof="logo-word" /></label>{/if}
				<label><input type="checkbox" bind:checked={compare} /> Show before / after</label>
			{/if}
		</div>
		<div class="card">
			<h3>Characters</h3>
			<select bind:value={app.charset} data-proof="charset">
				{#each CHARSETS as c}<option value={c.id}>{c.label}</option>{/each}
			</select>
			{#if app.charset === "custom"}<label>Your characters <input bind:value={app.customChars} data-proof="custom-chars" /></label>{/if}
			<small class={rep.verdict} data-proof="set-score">{rep.verdict.toUpperCase()} · {rep.score}/100{rep.needHelp ? ` · ${rep.needHelp} need help (see Characters)` : ""}</small>
		</div>
		<div class="card">
			<h3>Look</h3>
			<div class="looks">{#each LOOKS as l}<button class:on={app.color.look === l.id} onclick={() => { app.color.look = l.id; app.color.mode = l.id === "palette" ? "gradient" : "look"; uiSound.play("select"); }}>{l.label}</button>{/each}</div>
			<label>Colors <select bind:value={app.color.mode}><option value="look">From the look</option><option value="source">From the picture</option><option value="cycle">Palette, per character</option><option value="gradient">Palette, gradient</option><option value="brightness">Palette, by brightness</option></select></label>
			{#if app.color.mode !== "look" && app.color.mode !== "source"}
				<div class="palrow">{#if app.color.palette.length}<span class="strip" style="background:linear-gradient(90deg,{app.color.palette.join(",")},{app.color.palette.at(-1)})"></span>{:else}<small>No palette yet: pick one on the Palettes tab.</small>{/if}</div>
			{/if}
		</div>
		<div class="card">
			<h3>Grid</h3>
			<label>Columns {app.grid.cols}<input type="range" min="16" max="240" bind:value={app.grid.cols} data-proof="cols" /></label>
			<label>Contrast {app.grid.contrast.toFixed(1)}<input type="range" min="0.3" max="3" step="0.1" bind:value={app.grid.contrast} /></label>
			<label>Brightness {app.grid.brightness.toFixed(2)}<input type="range" min="-0.6" max="0.6" step="0.02" bind:value={app.grid.brightness} /></label>
			<label>Glow {app.render.glow}<input type="range" min="0" max="30" bind:value={app.render.glow} /></label>
			<label><input type="checkbox" bind:checked={app.grid.invert} /> Invert</label>
			<label><input type="checkbox" bind:checked={app.grid.autoLevels} /> Auto levels (fills in dim pictures)</label>
			<label><input type="checkbox" bind:checked={app.transparent} /> See-through background</label>
			<label>Background <input type="color" bind:value={app.render.background} /></label>
		</div>
	</aside>
	<section
		class="stage"
		class:drag={dragging}
		class:clear={app.transparent}
		role="region"
		aria-label="Preview, drop a file here"
		ondragover={(e) => { e.preventDefault(); dragging = true; }}
		ondragleave={() => (dragging = false)}
		ondrop={(e) => { e.preventDefault(); dragging = false; takeFile(e.dataTransfer?.files[0]); }}
	>
		<div class="views">
			{#if compare && app.source}<img class="before" src={app.source.preview} alt="Before" />{/if}
			<canvas bind:this={canvas} data-proof="art"></canvas>
		</div>
		<div class="bar">
			<button class="primary" onclick={() => png(false)}>Save PNG</button>
			<button onclick={() => png(true)}>Save see-through PNG</button>
			<button onclick={txt}>Save .txt</button>
			<button onclick={copyText}>Copy text</button>
			<span class="note">{note || "Drop a picture anywhere on this side."}</span>
		</div>
	</section>
</div>

<style>
	.wrap{display:flex;gap:12px;height:calc(100vh - 70px)}
	aside{width:300px;flex:none;overflow:auto}
	.row{display:flex;gap:6px;margin-top:8px}.row input{flex:1;min-width:0}
	.looks{display:flex;flex-wrap:wrap;gap:4px}.looks button{font-size:12px;padding:4px 7px}
	select,label input[type=range]{width:100%}
	.stage{flex:1;display:flex;flex-direction:column;min-width:0;border:1px dashed transparent;border-radius:10px}
	.stage.drag{border-color:var(--accent)}
	.views{flex:1;min-height:0;display:flex;gap:10px}
	canvas,.before{flex:1;min-width:0;height:100%;width:100%;object-fit:contain;background:#05060a;border-radius:10px}
	.seg{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.seg button{font-size:12px;padding:4px 7px}
	.clear canvas,.clear .before{background:repeating-conic-gradient(#222 0 25%,#333 0 50%) 0 0/20px 20px}
	.bar{display:flex;gap:6px;align-items:center;padding-top:8px;flex-wrap:wrap}.note{opacity:.7;font-size:12px}
	small{display:block;margin-top:6px;opacity:.7}
	.strip{display:block;height:16px;border-radius:4px;margin-top:6px}
</style>
