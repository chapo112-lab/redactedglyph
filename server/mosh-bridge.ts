import type { Plugin } from "vite";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** POST /api/send-to-mosh: save a sticker PNG (and its text) into ~/Moshes/stickers,
 * the shared folder redactedMosh can pick stickers up from. Local only. */
export const STICKER_DIR = process.env.REDACTED_STICKER_DIR || join(homedir(), "Moshes", "stickers");

export function saveSticker(body: { name?: string; png?: string; text?: string; look?: string }, dir = STICKER_DIR) {
	const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(body.png ?? "");
	if (!m) throw new Error("Expected a PNG");
	const bytes = Buffer.from(m[1], "base64");
	if (bytes.length > 25 * 1024 * 1024) throw new Error("Sticker is too big (over 25 MB)");
	const safe = (body.name ?? "glyph").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "glyph";
	mkdirSync(dir, { recursive: true });
	let file = `${safe}.png`;
	for (let i = 2; existsSync(join(dir, file)); i++) file = `${safe}-${i}.png`;
	writeFileSync(join(dir, file), bytes);
	const indexPath = join(dir, "index.json");
	let index: unknown[] = [];
	try { index = JSON.parse(readFileSync(indexPath, "utf8")); if (!Array.isArray(index)) index = []; } catch { /* new */ }
	index.unshift({ file, name: safe, look: body.look ?? "", text: (body.text ?? "").slice(0, 20000), from: "redactedGlyph", at: new Date().toISOString() });
	writeFileSync(indexPath, JSON.stringify(index.slice(0, 500), null, 1));
	return join(dir, file);
}

export function moshBridge(): Plugin {
	return {
		name: "glyph:mosh-bridge",
		configureServer(server) {
			server.middlewares.use("/api/send-to-mosh", (req, res) => {
				if (req.method !== "POST") { res.statusCode = 405; res.end(); return; }
				let raw = "";
				req.setEncoding("utf8");
				req.on("data", (d) => { raw += d; if (raw.length > 40e6) req.destroy(); });
				req.on("end", () => {
					try {
						const path = saveSticker(JSON.parse(raw));
						res.setHeader("content-type", "application/json");
						res.end(JSON.stringify({ path }));
					} catch (e) {
						res.statusCode = 400;
						res.end(String((e as Error).message));
					}
				});
			});
		},
	};
}
