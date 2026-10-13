<script lang="ts">
	import { HELP, helpFor } from "../help";
	let { topic, onClose }: { topic: string; onClose: () => void } = $props();
	let open = $state(topic);
	const sec = $derived(helpFor(open));
</script>
<div class="shade" role="presentation" onclick={onClose}></div>
<aside class="help" data-proof="help-panel">
	<header><b>Help</b><button onclick={onClose} aria-label="Close help">✕</button></header>
	<nav>{#each HELP as h}<button class:on={h.id === open} onclick={() => (open = h.id)}>{h.title}</button>{/each}</nav>
	<h2>{sec.title}</h2>
	{#each sec.body as p}<p>{p}</p>{/each}
	<p class="pdf"><a href="/guide.pdf" target="_blank">Open the full PDF guide</a></p>
</aside>
<style>
	.shade{position:fixed;inset:0;background:#0006;z-index:20}
	.help{position:fixed;right:0;top:0;bottom:0;width:min(440px,92vw);background:var(--panel);border-left:1px solid var(--line);padding:14px;overflow:auto;z-index:21}
	header{display:flex;justify-content:space-between;align-items:center}
	nav{display:flex;flex-wrap:wrap;gap:4px;margin:10px 0}nav button{font-size:12px;padding:4px 8px}
	h2{font-size:18px;margin:8px 0}p{color:#c3cdee}a{color:#7fa4ff}
</style>
