/** SVG export: real text, so it stays sharp at any size. */
export interface SvgOptions { cellW: number; cellH: number; fontPx: number; font: string; background: string | null; bold: boolean; glow: number }

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function toSvg(chars: string[][], colorAt: (r: number, c: number) => string, o: SvgOptions): string {
	const rows = chars.length, cols = Math.max(0, ...chars.map((r) => r.length));
	const W = Math.ceil(cols * o.cellW), H = Math.ceil(rows * o.cellH);
	const parts: string[] = [];
	parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
	if (o.glow > 0) parts.push(`<defs><filter id="g" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${(o.glow / 3).toFixed(1)}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`);
	if (o.background) parts.push(`<rect width="100%" height="100%" fill="${esc(o.background)}"/>`);
	parts.push(`<g font-family="${esc(o.font)}" font-size="${o.fontPx}" ${o.bold ? 'font-weight="bold" ' : ""}text-anchor="middle" dominant-baseline="central"${o.glow > 0 ? ' filter="url(#g)"' : ""}>`);
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < chars[r].length; c++) {
			const ch = chars[r][c];
			if (!ch || ch === " " || ch === "\u2800") continue;
			parts.push(`<text x="${((c + 0.5) * o.cellW).toFixed(1)}" y="${((r + 0.5) * o.cellH).toFixed(1)}" fill="${esc(colorAt(r, c))}">${esc(ch)}</text>`);
		}
	}
	parts.push("</g></svg>");
	return parts.join("\n");
}
