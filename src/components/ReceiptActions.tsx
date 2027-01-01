"use client";
import { useEffect, useState } from "react";
import type { ReceiptData } from "@/lib/receipt";
import { receiptImage } from "@/lib/receiptImage";
import { rememberReceipt } from "@/lib/receiptStore";

export function ReceiptActions({ r, k }: { r: ReceiptData; k: string }) {
  const [image, setImage] = useState<File | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    rememberReceipt({ no: r.no, k, total: r.total, date: r.date });
    // Drawn ahead of time: phones only open the share sheet straight from a tap.
    receiptImage(r).then((blob) => setImage(new File([blob], `receipt-${r.no}.png`, { type: "image/png" }))).catch(() => setNote("Use Print or save as PDF instead."));
  }, [r, k]);

  function save() {
    const url = URL.createObjectURL(image!);
    const a = document.createElement("a");
    a.href = url; a.download = image!.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function send() {
    const message = `Senator Prime Ventures receipt ${r.no}, ${r.total} paid.\n${location.origin}/order/${r.no}?k=${k}`;
    if (navigator.canShare?.({ files: [image!] })) {
      try { await navigator.share({ files: [image!], text: message }); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    save();
    setNote("The picture is saved to your downloads. Attach it in WhatsApp if you want to send it as an image.");
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  }

  return (
    <div className="stack noprint" style={{ alignItems: "center" }}>
      <div className="row" style={{ justifyContent: "center" }}>
        <button type="button" className="btn gold" disabled={!image} onClick={send}>Send to WhatsApp</button>
        <button type="button" className="btn" disabled={!image} onClick={save}>Download receipt</button>
        <button type="button" className="ghost" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      {note && <p className="muted" role="status">{note}</p>}
    </div>
  );
}
