import type { Plugin } from "vite";
/** Phase 5 fills this in: POST /api/send-to-mosh writes stickers to ~/Moshes/stickers. */
export function moshBridge(): Plugin {
	return { name: "glyph:mosh-bridge" };
}
