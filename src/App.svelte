<script lang="ts">
	import { uiSound } from "./lib/sound/ui-sound";
	import HelpPanel from "./lib/ui/HelpPanel.svelte";
	import Make from "./lib/ui/Make.svelte";
	import Characters from "./lib/ui/Characters.svelte";
	import Palettes from "./lib/ui/Palettes.svelte";
	import Animate from "./lib/ui/Animate.svelte";
	import Export from "./lib/ui/Export.svelte";
	import CardMaker from "./lib/ui/CardMaker.svelte";
	const TABS = ["Make", "Characters", "Palettes", "Animate", "Card Maker", "Export"] as const;
	type Tab = (typeof TABS)[number];
	const HELP_FOR: Record<Tab, string> = { Make: "make", Characters: "characters", Palettes: "palettes", Animate: "animate", "Card Maker": "cards", Export: "export" };
	let tab = $state<Tab>("Make");
	let help = $state<string | null>(null);
	const version = __APP_VERSION__;
	function go(t: Tab) { tab = t; uiSound.play("nav"); }
</script>
<div class="top">
	<span class="brand"><span class="face"></span><span class="word">redactedGlyph</span></span>
	<nav>{#each TABS as t}<button class:on={tab === t} onclick={() => go(t)} data-tab={t}>{t}</button>{/each}</nav>
	<span class="right"><span class="ver" data-proof="version">v{version}</span><button onclick={() => (help = HELP_FOR[tab])}>? Help</button></span>
</div>
<main data-tab-body={tab}>
	{#if tab === "Make"}<Make />{:else if tab === "Characters"}<Characters />{:else if tab === "Palettes"}<Palettes />{:else if tab === "Animate"}<Animate />{:else if tab === "Card Maker"}<CardMaker />{:else}<Export />{/if}
</main>
{#if help}<HelpPanel topic={help} onClose={() => (help = null)} />{/if}
<style>
	.top{display:flex;align-items:center;gap:14px;padding:8px 14px;background:#11151f;border-bottom:1px solid var(--line);flex-wrap:wrap}
	.brand{display:flex;align-items:center;gap:8px}
	.face{width:34px;height:34px;border-radius:8px;background:url(/brand/code-face-full.webp) center/contain no-repeat #000}
	.word{font:700 18px ui-monospace,monospace;background:linear-gradient(90deg,#f33,#fa0,#ff3,#3f6,#3cf,#a6f);-webkit-background-clip:text;background-clip:text;color:transparent}
	nav{display:flex;gap:6px;flex-wrap:wrap}.right{margin-left:auto;display:flex;gap:10px;align-items:center}.ver{opacity:.6;font-size:12px}
	main{padding:14px}
</style>
