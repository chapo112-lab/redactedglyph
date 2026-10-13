<script lang="ts">
	import { app, currentChars, persist } from "../state.svelte";
	import { checkChars } from "../measure";
	import { CHARSETS } from "../../../packages/codeart-core/charsets";
	import { uiSound } from "../sound/ui-sound";

	let typed = $state(app.charset === "custom" ? app.customChars : currentChars());
	const rep = $derived((JSON.stringify(app.fix), checkChars(typed, app.fix)));
	const groups = [...new Set(CHARSETS.map((c) => c.group))];
	// Score every built-in set once, on this computer's fonts.
	const scores = new Map(CHARSETS.map((c) => [c.id, checkChars(c.chars, { substitute: false, resize: false, keepExact: true })]));
	let name = $state("");

	function pick(id: string) {
		app.charset = id;
		typed = CHARSETS.find((c) => c.id === id)!.chars;
		uiSound.play("select");
	}
	function useTyped() {
		app.customChars = typed;
		app.charset = "custom";
		persist();
		uiSound.play("fill");
	}
	function saveSet() {
		const n = name.trim() || `My set ${app.safeSets.length + 1}`;
		app.safeSets = [{ name: n, chars: rep.ramp.join("") }, ...app.safeSets.filter((s) => s.name !== n)].slice(0, 60);
		name = "";
		persist();
		uiSound.play("done");
	}
	function insert(ch: string) { typed += ch; }
	const QUICK = "ᚠᚢᚦᚨᚱᚲᚷᛉᛟ☘✠❖✝☦☥✡☪☯☸ॐ★✦☾♥☠⚡🔥💀✨ꙮ🜂🬀";
</script>

<div class="wrap">
	<aside>
		<div class="card">
			<h3>Type or paste characters</h3>
			<textarea rows="3" bind:value={typed} data-proof="typed"></textarea>
			<div class="quick">{#each [...QUICK] as q}<button onclick={() => insert(q)}>{q}</button>{/each}</div>
			<button class="primary" onclick={useTyped} data-proof="use-typed">Use these for my art</button>
		</div>
		<div class="card">
			<h3>Set score on this computer</h3>
			<div class="big {rep.verdict}" data-proof="score">{rep.verdict.toUpperCase()} · {rep.score}/100</div>
			{rep.needHelp} of {rep.chars.length - 1} characters need help
		</div>
		<div class="card">
			<h3>Auto-fix</h3>
			<label><input type="checkbox" bind:checked={app.fix.substitute} disabled={app.fix.keepExact} /> Swap problem characters for look-alikes</label>
			<label><input type="checkbox" bind:checked={app.fix.resize} disabled={app.fix.keepExact} /> Widen the grid for wide characters</label>
			<label><input type="checkbox" bind:checked={app.fix.keepExact} /> Keep exactly what I typed</label>
		</div>
		<div class="card">
			<h3>Save as a safe set</h3>
			<div class="row"><input placeholder="Name" bind:value={name} /><button onclick={saveSet} disabled={rep.verdict === "poor" && !app.fix.substitute}>Save</button></div>
			<div class="sets">{#each app.safeSets as s}<button title={s.chars} onclick={() => { typed = s.chars; useTyped(); }}>{s.name} ✓</button>{/each}</div>
		</div>
	</aside>
	<section>
		{#if rep.warnings.length}
			<div class="card warn" data-proof="warnings">{#each rep.warnings as w}<p><b class="ok">⚠ Heads up:</b> {w}</p>{/each}</div>
		{/if}
		<div class="card">
			<h3>Character check</h3>
			<table>
				<thead><tr><th>Char</th><th>Shows up here</th><th>Width</th><th>Darkness</th><th>Verdict</th><th>Problem</th><th>Fix</th></tr></thead>
				<tbody>
					{#each rep.chars.filter((c) => c.ch !== " ") as c}
						<tr>
							<td class="ch">{c.ch}</td>
							<td class={c.missing ? "poor" : "good"}>{c.missing ? "no (empty box)" : "yes"}</td>
							<td class={c.width > 1.35 ? "poor" : c.width > 1.12 || c.ambiguous ? "ok" : "good"}>{c.width > 1.35 ? "double" : c.width > 1.12 ? "wide" : c.ambiguous ? "may vary" : "single"}</td>
							<td><span class="ink" style="width:{Math.round(c.ink * 100)}%"></span></td>
							<td class={c.verdict}>{c.verdict}</td>
							<td class="dim">{c.problems.join("; ") || "—"}</td>
							<td>{c.fix || "—"}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<p class="dim">Drawing order, light → dark: <span class="ramp">{rep.ramp.join(" ")}</span></p>
		</div>
		<div class="card">
			<h3>All sets, scored on this computer</h3>
			{#each groups as g}
				<p class="g">{g}</p>
				<div class="sets">
					{#each CHARSETS.filter((c) => c.group === g) as c}
						{@const s = scores.get(c.id)!}
						<button class:on={app.charset === c.id} onclick={() => pick(c.id)} data-set={c.id}>{c.label} <b class={s.verdict}>● {s.verdict}</b></button>
					{/each}
				</div>
			{/each}
		</div>
	</section>
</div>

<style>
	.wrap{display:flex;gap:12px;height:calc(100vh - 70px)}
	aside{width:320px;flex:none;overflow:auto}section{flex:1;overflow:auto;min-width:0}
	textarea{width:100%;font-size:22px}.quick{display:flex;flex-wrap:wrap;gap:3px;margin:6px 0}.quick button{padding:2px 6px;font-size:16px}
	.big{font-size:28px;font-weight:700}.row{display:flex;gap:6px}.row input{flex:1;min-width:0}
	.sets{display:flex;flex-wrap:wrap;gap:4px}.sets button{font-size:12px}
	table{width:100%;border-collapse:collapse;font-size:13px}th{text-align:left;color:var(--dim);font-weight:500}td,th{padding:4px 6px;border-bottom:1px solid #1f2638}
	.ch{font-size:22px;font-family:ui-monospace,Menlo,"DejaVu Sans Mono",monospace}.ink{display:inline-block;height:8px;background:#7fa4ff;border-radius:4px;min-width:2px}
	.dim{color:#9aa8cf}.ramp{font:16px ui-monospace,monospace;color:#fff}.warn{border-color:var(--ok)}.warn p{margin:4px 0}.g{margin:8px 0 4px;color:var(--dim)}
</style>
