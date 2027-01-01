/** Receipts opened on this device, so they can be found again from the home page. */
export type Saved = { no: string; k: string; total: string; date: string };
const KEY = "spv-receipts";

export function savedReceipts(): Saved[] {
  try { const list = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(list) ? list.filter((r) => /^SPV-\d+$/.test(r?.no) && /^[a-f0-9]+$/.test(r?.k)) : []; }
  catch { return []; }
}
const write = (list: Saved[]) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 10))); } catch { /* private window */ } };
export const rememberReceipt = (r: Saved) => write([r, ...savedReceipts().filter((x) => x.no !== r.no)]);
export const forgetReceipts = () => write([]);
