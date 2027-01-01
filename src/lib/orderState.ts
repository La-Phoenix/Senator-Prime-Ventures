export const STATUS_LABEL = { new: "New", packed: "Packed", out: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled" } as const;
export type Status = keyof typeof STATUS_LABEL;
const STAY_LABEL: Record<Status, string> = { new: "Booked", packed: "Confirmed", out: "Checked in", delivered: "Checked out", cancelled: "Cancelled" };
export const statusLabel = (status: Status, stay: boolean) => (stay ? STAY_LABEL : STATUS_LABEL)[status];
const NEXT: Record<Status, Status[]> = { new: ["packed", "cancelled"], packed: ["out", "cancelled"], out: ["delivered", "cancelled"], delivered: [], cancelled: [] };
export const canMove = (from: Status, to: Status) => NEXT[from].includes(to);
export const nextStep = (from: Status) => NEXT[from].find((s) => s !== "cancelled");
export const orderNo = (id: number) => `SPV-${1000 + id}`;
export const idFromNo = (no: string) => { const m = /^\s*(?:SPV-)?(\d{4,9})\s*$/i.exec(no); const id = m ? Number(m[1]) - 1000 : 0; return id > 0 ? id : 0; };
