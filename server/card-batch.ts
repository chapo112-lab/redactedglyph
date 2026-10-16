/** POST /api/cards/batch — render a JSON or CSV batch into folders on this computer. */
import type { Plugin } from "vite";
import { homedir } from "node:os";
import { join } from "node:path";

export function cardBatchPlugin(): Plugin {
	const handle = (req: { method?: string; setEncoding(e: string): void; on(ev: string, cb: (c: string) => void): void; destroy(): void }, res: { statusCode: number; setHeader(k: string, v: string): void; end(s?: string): void }) => {
		if (req.method !== "POST") { res.statusCode = 405; res.end(); return; }
		let raw = "";
		req.setEncoding("utf8");
		req.on("data", (d) => { raw += d; if (raw.length > 2_000_000) req.destroy(); });
		req.on("end", () => {
			void (async () => {
				try {
					const body = JSON.parse(raw) as { text?: string; kind?: "json" | "csv"; out?: string; baseDir?: string };
					const { parseCards } = await import("../packages/codeart-core/cards/parse");
					const { renderCards } = await import("./render-cards");
					const cards = parseCards(body.text ?? "", body.kind);
					const out = (body.out && body.out.trim()) || join(homedir(), "Unsaid", "cards");
					const result = await renderCards(cards, { out, baseDir: body.baseDir || undefined, homeOnly: true });
					res.setHeader("content-type", "application/json");
					res.end(JSON.stringify({ out, made: result.made, warnings: result.warnings }));
				} catch (e) {
					res.statusCode = 400;
					res.setHeader("content-type", "application/json");
					res.end(JSON.stringify({ error: (e as Error).message }));
				}
			})();
		});
	};
	return {
		name: "glyph:card-batch",
		configureServer(server) { server.middlewares.use("/api/cards/batch", handle); },
		configurePreviewServer(server) { server.middlewares.use("/api/cards/batch", handle); },
	};
}
