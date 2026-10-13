<script lang="ts">
	import { app, persist } from "../state.svelte";
	import { PALETTES, PALETTE_GROUPS, searchPalettes, paletteFromPixels, type Palette } from "../../../packages/codeart-core/palettes";
	import { uiSound } from "../sound/ui-sound";

	let q = $state("");
	let group = $state("All");
	let draft = $state<string[]>(app.color.palette.length ? [...app.color.palette] : ["#ff2fd1", "#3d7bff"]);
	let draftName = $state("");
	let shown = $state(120);

	const mine = $derived<Palette[]>(app.myPalettes.map((p) => ({ ...p, group: "My palettes", tags: ["mine"] })));
	const list = $derived.by(() => {
		const all = [...mine, ...PALETTES];
		const inGroup = group === "All" ? all : all.filter((p) => p.group === group);
		return searchPalettes(q, inGroup);
	});

	function apply(p: { id: string; colors: string[] }) {
		app.paletteId = p.id;
		app.color.palette = [...p.colors];
		if (app.color.mode === "look" || app.color.mode === "source") app.color.mode = "gradient";
		draft = [...p.colors];
		persist();
		uiSound.play("select");
	}
	function saveDraft() {
		const id = `u${Date.now().toString(36)}`;
		app.myPalettes = [{ id, name: draftName.trim() || `My palette ${app.myPalettes.length + 1}`, colors: [...draft] }, ...app.myPalettes].slice(0, 100);
		draftName = "";
		apply({ id, colors: draft });
		uiSound.play("done");
	}
	function fromPicture() {
		if (!app.source) return;
		draft = paletteFromPixels(app.source.pixels, 5);
		apply({ id: "from-picture", colors: draft });
	}
	function forget(id: string) { app.myPalettes = app.myPalettes.filter((p) => p.id !== id); persist(); }
	const grad = (c: string[]) => `linear-gradient(90deg,${c.length > 1 ? c.join(",") : `${c[0]},${c[0]}`})`;
</script>

<div class="wrap">
	<aside>
		<div class="card">
			<h3>Browse</h3>
			{#each ["All", ...(mine.length ? ["My palettes"] : []), ...PALETTE_GROUPS] as g}
				<button class="g" class:on={group === g} onclick={() => { group = g; shown = 120; }}>{g} <small>{g === "All" ? PALETTES.length + mine.length : g === "My palettes" ? mine.length : PALETTES.filter((p) => p.group === g).length}</small></button>
			{/each}
		</div>
		<div class="card">
			<h3>Apply as</h3>
			<label><input type="radio" bind:group={app.color.mode} value="cycle" /> Per character, cycling</label>
			<label><input type="radio" bind:group={app.color.mode} value="gradient" /> Gradient across</label>
			<label><input type="radio" bind:group={app.color.mode} value="brightness" /> By brightness (dark → light)</label>
			{#if app.color.mode === "gradient"}<label>Angle {app.color.angle}°<input type="range" min="0" max="360" bind:value={app.color.angle} /></label>{/if}
		</div>
		<div class="card" data-proof="maker">
			<h3>Make your own</h3>
			<div class="strip" style="background:{grad(draft)}"></div>
			<div class="stops">
				{#each draft as _, i}
					<span class="stop"><input type="color" bind:value={draft[i]} />{#if draft.length > 1}<button onclick={() => (draft = draft.filter((_, j) => j !== i))} aria-label="Remove color">✕</button>{/if}</span>
				{/each}
				{#if draft.length < 8}<button onclick={() => (draft = [...draft, draft.at(-1) ?? "#ffffff"])}>+ color</button>{/if}
			</div>
			<div class="row"><input placeholder="Name" bind:value={draftName} /><button class="primary" onclick={saveDraft}>Save & use</button></div>
			<button onclick={() => apply({ id: "draft", colors: draft })}>Try it</button>
			<button onclick={fromPicture} disabled={!app.source} title={app.source ? "" : "Load a picture on Make first"}>Pick from my picture</button>
		</div>
	</aside>
	<section>
		<div class="top">
			<input class="search" placeholder="Search by color or mood… (navy gold, neon, sunset)" bind:value={q} data-proof="palette-search" />
			<span class="count">{list.length} palettes</span>
		</div>
		<div class="grid">
			{#each list.slice(0, shown) as p (p.id)}
				<button class="pal" class:on={app.paletteId === p.id} onclick={() => apply(p)} data-pal={p.id}>
					<span class="strip" style="background:{grad(p.colors)}"></span>
					<span class="sw">{#each p.colors as c}<i style="background:{c}"></i>{/each}</span>
					<b>{p.name}</b><small>{p.group}</small>
					{#if p.group === "My palettes"}<span class="x" role="button" tabindex="0" onclick={(e) => { e.stopPropagation(); forget(p.id); }} onkeydown={() => forget(p.id)}>delete</span>{/if}
				</button>
			{/each}
		</div>
		{#if list.length > shown}<button class="more" onclick={() => (shown += 120)}>Show more ({list.length - shown} left)</button>{/if}
		<p class="dim">Brand- and team-inspired palettes are colors only, named by their colors. No team or company names or logos are included.</p>
	</section>
</div>

<style>
	.wrap{display:flex;gap:12px;height:calc(100vh - 70px)}
	aside{width:300px;flex:none;overflow:auto}section{flex:1;overflow:auto;min-width:0}
	.g{display:flex;justify-content:space-between;width:100%;margin:2px 0;text-align:left}.g small{opacity:.6}
	.strip{display:block;height:30px;border-radius:6px}.stops{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.stop{display:flex}.stop input{width:36px;height:30px;padding:0}.stop button{padding:2px 5px}
	.row{display:flex;gap:6px;margin:6px 0}.row input{flex:1;min-width:0}
	.top{display:flex;gap:10px;align-items:center;margin-bottom:10px}.search{flex:1;padding:8px}.count{opacity:.7}
	.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
	.pal{display:flex;flex-direction:column;gap:4px;text-align:left;background:var(--card);padding:8px;position:relative}
	.pal.on{outline:2px solid var(--accent)}.pal small{opacity:.6;font-size:11px}
	.sw{display:flex;gap:2px}.sw i{width:18px;height:18px;border-radius:4px;border:1px solid #0006}
	.x{position:absolute;right:8px;bottom:8px;font-size:11px;color:var(--poor)}
	.more{margin:12px 0}.dim{opacity:.6;font-size:12px}
</style>
