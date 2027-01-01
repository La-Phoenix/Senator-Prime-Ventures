/** Draws the receipt as a PNG in the browser, so it can be saved or shared to WhatsApp as a picture. */
import type { ReceiptData } from "./receipt";

const W = 1080, PAD = 96;

export async function receiptImage(r: ReceiptData): Promise<Blob> {
  const css = getComputedStyle(document.documentElement);
  const serif = `${css.getPropertyValue("--font-display") || "Georgia"}, Georgia, serif`;
  const sans = `${css.getPropertyValue("--font-body") || "system-ui"}, system-ui, sans-serif`;
  await document.fonts.ready;
  const logo = new Image();
  logo.src = "/icons/icon-192.png";
  await logo.decode().catch(() => {});

  // Drawn once on a tall canvas, then cut to the height actually used.
  const draft = document.createElement("canvas");
  draft.width = W; draft.height = 1500 + r.lines.length * 130;
  const c = draft.getContext("2d")!;
  c.fillStyle = "#FFFAF0"; c.fillRect(0, 0, W, draft.height);
  let y = 0;
  const text = (s: string, x: number, size: number, opts: { font?: string; weight?: number; color?: string; align?: CanvasTextAlign } = {}) => {
    c.font = `${opts.weight ?? 400} ${size}px ${opts.font ?? sans}`; c.fillStyle = opts.color ?? "#1A140C"; c.textAlign = opts.align ?? "left"; c.fillText(s, x, y);
  };
  const wrap = (s: string, size: number, max: number) => {
    c.font = `600 ${size}px ${sans}`;
    const out: string[] = [""];
    for (const word of s.split(/\s+/)) {
      const next = out[out.length - 1] ? `${out[out.length - 1]} ${word}` : word;
      if (c.measureText(next).width > max && out[out.length - 1]) out.push(word); else out[out.length - 1] = next;
    }
    return out;
  };
  const rule = () => { c.strokeStyle = "#D9A84E"; c.lineWidth = 2; c.beginPath(); c.moveTo(PAD, y); c.lineTo(W - PAD, y); c.stroke(); };

  c.fillStyle = "#0B0905"; c.fillRect(0, 0, W, 360);
  if (logo.complete && logo.naturalWidth) c.drawImage(logo, W / 2 - 75, 44, 150, 150);
  y = 262; text("SENATOR PRIME VENTURES", W / 2, 44, { font: serif, weight: 700, color: "#F6D590", align: "center" });
  y = 316; text(r.stay ? "BOOKING RECEIPT" : "RECEIPT", W / 2, 26, { color: "#F5F2EA", align: "center" });
  y = 450; text(r.no, W / 2, 68, { font: serif, weight: 700, align: "center" });
  y += 46; text(r.date, W / 2, 28, { color: "#625642", align: "center" });
  y += 78; text("✓ PAID", W / 2, 32, { weight: 600, color: "#7A4F06", align: "center" });
  y += 50; rule();
  for (const line of r.lines) {
    y += 56; text(line.total, W - PAD, 34, { weight: 600, align: "right" });
    for (const part of wrap(line.name, 34, W - PAD * 2 - 260)) { text(part, PAD, 34, { weight: 600 }); y += 42; }
    text(line.detail, PAD, 28, { color: "#625642" });
  }
  y += 44; rule();
  for (const [label, value] of r.sums) { y += 54; text(label, PAD, 30, { color: "#625642" }); text(value, W - PAD, 30, { align: "right" }); }
  y += 80; text("Total paid", PAD, 38, { weight: 600 }); text(r.total, W - PAD, 56, { weight: 600, align: "right" });
  y += 44; rule();
  for (const [label, value] of [...r.facts, ["Billed to", `${r.name}, ${r.phone}`], ["Paystack reference", r.reference]]) {
    y += 56; text(label.toUpperCase(), PAD, 22, { weight: 600, color: "#7A4F06" });
    for (const part of wrap(value, 30, W - PAD * 2)) { y += 40; text(part, PAD, 30); }
  }
  y += 100; text("Thank you.", W / 2, 46, { font: serif, weight: 700, align: "center" });
  y += 46; text("WhatsApp +234 815 076 8858", W / 2, 26, { color: "#625642", align: "center" });

  const out = document.createElement("canvas");
  out.width = W; out.height = y + 70;
  out.getContext("2d")!.drawImage(draft, 0, 0);
  return new Promise((resolve, reject) => out.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw the receipt."))), "image/png"));
}
