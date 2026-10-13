export function downloadBlob(blob: Blob, name: string) {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = name;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export const canvasBlob = (c: HTMLCanvasElement, type = "image/png") =>
	new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("Could not make the image"))), type));
export const baseName = (n: string) => (n.replace(/\.[^.]+$/, "") || "glyph").replace(/[^\w-]+/g, "-").slice(0, 40);
