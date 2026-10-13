import { expect, test } from "bun:test";
import { PALETTES, searchPalettes, paletteFromPixels, nameFor } from "./palettes";

// Words that must never appear: team, league, school and company names.
const BANNED = /\b(nfl|nba|mlb|nhl|mls|ncaa|lakers|celtics|bulls|knicks|yankees|dodgers|cowboys|packers|steelers|patriots|eagles|raiders|chiefs|giants|bears|lions|warriors|heat|cubs|red sox|mets|bruins|rangers|maple leafs|canadiens|blackhawks|penguins|crimson tide|longhorns|buckeyes|wolverines|gators|seminoles|coca|cola|pepsi|starbucks|walmart|target|nike|adidas|apple|google|netflix|spotify|youtube|facebook|meta|amazon|mcdonald|ikea|tiktok|instagram|twitter|twitch|reddit|whatsapp|linkedin|snapchat|paypal|visa|mastercard|lego|ferrari|shell|dhl|ups|fedex|home depot|lowe|best buy|subway|chipotle|airbnb|uber|lyft)\b/i;

test("400+ palettes, unique ids and names, valid colors", () => {
	expect(PALETTES.length).toBeGreaterThanOrEqual(400);
	expect(new Set(PALETTES.map((p) => p.id)).size).toBe(PALETTES.length);
	expect(new Set(PALETTES.map((p) => p.name)).size).toBe(PALETTES.length);
	for (const p of PALETTES) {
		expect(p.colors.length).toBeGreaterThan(0);
		for (const c of p.colors) expect(c).toMatch(/^#[0-9a-f]{6}$/);
	}
});
test("brand and team palettes exist and use no trademarked names", () => {
	expect(PALETTES.filter((p) => p.group.startsWith("Team")).length).toBeGreaterThan(100);
	expect(PALETTES.filter((p) => p.group === "Brand-inspired").length).toBeGreaterThan(30);
	for (const p of PALETTES) expect(`${p.name} ${p.tags.join(" ")}`).not.toMatch(BANNED);
});
test("search by color words", () => {
	const r = searchPalettes("navy gold");
	expect(r.length).toBeGreaterThan(0);
	expect(nameFor(["#000000", "#ffffff"])).toBe("Black & white");
});
test("palette from pixels finds the two colors", () => {
	const px = new Uint8ClampedArray(400 * 4);
	for (let i = 0; i < 400; i++) px.set(i < 200 ? [255, 0, 0, 255] : [0, 0, 255, 255], i * 4);
	const cols = paletteFromPixels(px, 2);
	expect(cols.sort()).toEqual(["#0000ff", "#ff0000"]);
});
