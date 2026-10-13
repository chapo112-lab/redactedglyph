/** GET /__redacted/id answers {"app":"<id>"} so the suite launcher can tell its own
 * app from some other program that happens to hold the same port. */
import type { Plugin } from "vite";

export function appIdentityPlugin(app: string, version = ""): Plugin {
	const handle = (_req: unknown, res: { setHeader(k: string, v: string): void; end(s: string): void }) => {
		res.setHeader("Content-Type", "application/json");
		res.setHeader("Cache-Control", "no-store");
		res.end(JSON.stringify({ app, version, pid: process.pid }));
	};
	return {
		name: "redacted:app-identity",
		configureServer(server) { server.middlewares.use("/__redacted/id", handle); },
		configurePreviewServer(server) { server.middlewares.use("/__redacted/id", handle); },
	};
}
