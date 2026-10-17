import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { moshBridge } from "./server/mosh-bridge.ts";
import { appIdentityPlugin } from "./server/app-identity.ts";
import { cardBatchPlugin } from "./server/card-batch.ts";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

export default defineConfig({
	plugins: [svelte(), moshBridge(), appIdentityPlugin("redactedglyph", pkg.version), cardBatchPlugin()],
	define: { __APP_VERSION__: JSON.stringify(pkg.version) },
	server: { port: Number(process.env.REDACTED_GLYPH_PORT) || 4702, strictPort: true, host: "localhost" },
	preview: { port: Number(process.env.REDACTED_GLYPH_PORT) || 4702, strictPort: true, host: "localhost" },
});
