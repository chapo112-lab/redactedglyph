import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { moshBridge } from "./server/mosh-bridge.ts";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

export default defineConfig({
	plugins: [svelte(), moshBridge()],
	define: { __APP_VERSION__: JSON.stringify(pkg.version) },
	server: { port: 8790, strictPort: true, host: "127.0.0.1" },
	preview: { port: 8790, strictPort: true, host: "127.0.0.1" },
});
