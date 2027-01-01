"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endAdminSession, requireAdmin, startAdminSession } from "@/lib/adminAuth";
import { deleteCategory, deleteProduct, moveCategory, saveCategory, saveProduct, setCategoryVisible, setProductPublished } from "@/lib/catalog";
import { moveOrder, OrderError } from "@/lib/orders";
import type { Status } from "@/lib/orderState";
import { addBlock, confirmRequest, removeBlock, syncCalendar } from "@/lib/stays";
import { checkAdminPassword } from "@/lib/password";
import { nairaToKobo } from "@/lib/money";
import { addZone, deleteZone, updateZone } from "@/lib/zones";
import { clientIp, rateLimit, rateLimitReset } from "@/lib/rateLimit";
import { addScene, placeTag, removeScene, removeTag, setSceneVisible } from "@/lib/showroom";

export type FormState = { error?: string };

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const key = "login:" + clientIp(await headers());
  if (!rateLimit(key, 8, 10 * 60_000)) return { error: "Too many tries. Wait 10 minutes and try again." };
  if (!checkAdminPassword(String(form.get("password") ?? ""))) return { error: "That password is not right." };
  rateLimitReset(key);
  await startAdminSession();
  redirect("/admin");
}
export async function logout() { await endAdminSession(); redirect("/admin/login"); }

// Every action below is a public endpoint, so each one checks the session itself.
const idOf = (form: FormData) => Number(form.get("id")) || 0;
const parse = (form: FormData) => { try { return JSON.parse(String(form.get("data"))); } catch { return null; } };
const done = (path: string, notice?: string): never => {
  revalidatePath("/admin", "layout");
  redirect(notice ? `${path}?notice=${encodeURIComponent(notice)}` : path);
};

export async function submitCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const result = await saveCategory(parse(form), idOf(form) || undefined);
  if (!result.ok) return { error: result.error };
  return done("/admin/categories", "Category saved.");
}
export async function toggleCategory(form: FormData) { await requireAdmin(); await setCategoryVisible(idOf(form), form.get("visible") === "true"); done("/admin/categories"); }
export async function reorderCategory(form: FormData) { await requireAdmin(); await moveCategory(idOf(form), form.get("direction") === "up" ? -1 : 1); done("/admin/categories"); }
export async function removeCategory(form: FormData) {
  await requireAdmin();
  const result = await deleteCategory(idOf(form));
  done("/admin/categories", result.ok ? "Category deleted." : result.error);
}

export async function submitProduct(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const result = await saveProduct(parse(form), idOf(form) || undefined);
  if (!result.ok) return { error: result.error };
  return done("/admin/products", "Product saved.");
}
export async function toggleProduct(form: FormData) {
  await requireAdmin();
  const result = await setProductPublished(idOf(form), form.get("publish") === "true");
  done("/admin/products", result.ok ? undefined : result.error);
}
export async function removeProduct(form: FormData) { await requireAdmin(); await deleteProduct(idOf(form)); done("/admin/products", "Product deleted."); }

export async function createScene(name: string, image: string): Promise<FormState> {
  await requireAdmin();
  const result = await addScene(name, image);
  if (!result.ok) return { error: result.error };
  return done(`/admin/showroom/${result.id}`);
}
export async function tagScene(input: { sceneId: number; productId: number; x: number; y: number }): Promise<FormState> {
  await requireAdmin();
  const result = await placeTag(input);
  revalidatePath("/admin", "layout");
  return result.ok ? {} : { error: result.error };
}
export async function untagScene(form: FormData) { await requireAdmin(); await removeTag(idOf(form)); done(`/admin/showroom/${Number(form.get("scene")) || ""}`); }
export async function toggleScene(form: FormData) { await requireAdmin(); await setSceneVisible(idOf(form), form.get("visible") === "true"); done("/admin/showroom"); }
export async function deleteScene(form: FormData) { await requireAdmin(); await removeScene(idOf(form)); done("/admin/showroom", "Scene deleted."); }

// Return to wherever the button was pressed, but never outside the orders pages.
const ordersPage = (form: FormData) => { const back = String(form.get("back")); return /^\/admin\/orders(\/SPV-\d+)?$/.test(back) ? back : "/admin/orders"; };
export async function advanceOrder(form: FormData) {
  await requireAdmin();
  try { await moveOrder(idOf(form), String(form.get("to")) as Status); }
  catch (e) { if (e instanceof OrderError) done(ordersPage(form), e.message); throw e; }
  done(ordersPage(form));
}
export async function saveZone(form: FormData) {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim().slice(0, 40), raw = String(form.get("fee") ?? "").trim();
  const fee = raw === "0" ? 0 : nairaToKobo(raw);
  if (name.length < 2 || fee === null) done("/admin/delivery", "Enter an area name and a fee in Naira (0 for free).");
  const ok = idOf(form) ? await updateZone(idOf(form), { name, feeKobo: fee! }) : await addZone(name, fee!);
  done("/admin/delivery", ok ? "Saved." : "There is already an area with that name.");
}
export async function toggleZone(form: FormData) { await requireAdmin(); await updateZone(idOf(form), { active: form.get("active") === "true" }); done("/admin/delivery"); }
export async function removeZone(form: FormData) { await requireAdmin(); await deleteZone(idOf(form)); done("/admin/delivery", "Area deleted."); }

const stayPage = (form: FormData) => `/admin/products/${Number(form.get("product")) || 0}`;
export async function addStayBlock(form: FormData) {
  await requireAdmin();
  const problem = await addBlock(Number(form.get("product")) || 0, String(form.get("from")), String(form.get("to")), String(form.get("note") ?? ""));
  done(stayPage(form), problem ?? "Nights closed.");
}
export async function removeStayBlock(form: FormData) { await requireAdmin(); await removeBlock(idOf(form)); done(stayPage(form), "Nights open again."); }
export async function syncStayCalendar(form: FormData) {
  await requireAdmin();
  let notice: string;
  try { notice = `Synced: ${await syncCalendar(Number(form.get("product")) || 0)} booked period(s) found.`; }
  catch (e) { console.error("[calendar]", (e as Error).message); notice = e instanceof OrderError ? e.message : "Could not reach that calendar. Try again."; }
  done(stayPage(form), notice);
}
export async function confirmStayRequest(form: FormData) {
  await requireAdmin();
  try { await confirmRequest(idOf(form)); }
  catch (e) { if (e instanceof OrderError) done(ordersPage(form), e.message); throw e; }
  done(ordersPage(form), "Confirmed. Those nights are now closed.");
}
