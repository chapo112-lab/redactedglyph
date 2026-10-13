/** Builds public/guide.pdf from the same help text the app shows, plus screenshots. */
import { HELP } from "../src/lib/help";
import { writeFileSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const SHOTS: Record<string, string[]> = {
	start: ["p6-help"], make: ["p1-make-face"], characters: ["p2-runes-ok", "p2-sets"], palettes: ["p3-palettes", "p3-art"],
	logo: ["p4-logo-both", "p4-logo-word"], animate: ["p5-animate"], export: ["p5-export"],
};
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const body = HELP.map((h) => `<section><h2>${esc(h.title)}</h2>${h.body.map((p) => `<p>${esc(p)}</p>`).join("")}${(SHOTS[h.id] ?? []).map((s) => `<img src="guide-media/${s}.png">`).join("")}</section>`).join("");
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{font:11.5pt/1.5 system-ui,sans-serif;color:#111;max-width:760px;margin:auto}
h1{font:800 34pt ui-monospace,monospace;color:#2b5cff;margin:0}
h2{color:#2b5cff;border-bottom:2px solid #dde;padding-bottom:4px;margin-top:28px}section{break-inside:auto}
img{width:100%;border:1px solid #ccd;border-radius:6px;margin:8px 0;break-inside:avoid}
.cover{text-align:center;padding-top:120px;page-break-after:always}.cover img{width:200px;border:0}
</style></head><body><div class="cover"><img src="../public/brand/code-face-full.webp"><h1>redactedGlyph</h1><p>Code-art guide · version ${pkg.version}</p><p>Pictures, logos and words into ASCII, rainbow code, braille, runes and more.</p></div>${body}</body></html>`;
writeFileSync("docs/guide.html", html);
const chrome = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
if (!chrome) throw new Error("Chrome is needed to print the guide");
execFileSync(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${process.cwd()}/public/guide.pdf`, `file://${process.cwd()}/docs/guide.html`], { stdio: "ignore" });
console.log("public/guide.pdf written");
