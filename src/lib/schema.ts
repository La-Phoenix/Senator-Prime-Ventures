import { bigint, boolean, date, index, integer, jsonb, pgEnum, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const sellingMode = pgEnum("selling_mode", ["buy", "reserve", "enquiry", "stay"]);
export const productStatus = pgEnum("product_status", ["draft", "published"]);
export const condition = pgEnum("condition", ["new", "used"]);
export const mediaKind = pgEnum("media_kind", ["image", "video"]);

export type AttributeField = { key: string; label: string; type: "text" | "number" | "select"; options: string[]; required: boolean };

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  sellingMode: sellingMode("selling_mode").notNull().default("buy"),
  fields: jsonb("fields").$type<AttributeField[]>().notNull().default([]),
  visible: boolean("visible").notNull().default(true),
  position: integer("position").notNull().default(0),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  /** Money is stored in kobo. bigint because vehicles exceed the 32-bit range. */
  priceKobo: bigint("price_kobo", { mode: "number" }).notNull(),
  quantity: integer("quantity").notNull().default(1),
  condition: condition("condition").notNull().default("new"),
  attributes: jsonb("attributes").$type<Record<string, string>>().notNull().default({}),
  status: productStatus("status").notNull().default("draft"),
  /** Stays only. */
  guests: integer("guests").notNull().default(2),
  cautionKobo: bigint("caution_kobo", { mode: "number" }).notNull().default(0),
  calendarUrl: text("calendar_url").notNull().default(""),
  calendarSyncedAt: timestamp("calendar_synced_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("products_category_idx").on(t.categoryId)]);

export const productMedia = pgTable("product_media", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  kind: mediaKind("kind").notNull(),
  url: text("url").notNull(),
  position: integer("position").notNull().default(0),
}, (t) => [index("product_media_product_idx").on(t.productId)]);

export const showroomScenes = pgTable("showroom_scenes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  image: text("image").notNull(),
  visible: boolean("visible").notNull().default(true),
  position: integer("position").notNull().default(0),
});

/** A point on a scene photo, as percentages so it stays put at any screen size. */
export const showroomTags = pgTable("showroom_tags", {
  id: serial("id").primaryKey(),
  sceneId: integer("scene_id").notNull().references(() => showroomScenes.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  x: integer("x").notNull(),
  y: integer("y").notNull(),
}, (t) => [uniqueIndex("showroom_tags_once").on(t.sceneId, t.productId)]);

export const orderStatus = pgEnum("order_status", ["new", "packed", "out", "delivered", "cancelled"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "paid", "failed"]);

export const deliveryZones = pgTable("delivery_zones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  feeKobo: bigint("fee_kobo", { mode: "number" }).notNull(),
  active: boolean("active").notNull().default(true),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  accessToken: text("access_token").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  method: text("method", { enum: ["delivery", "pickup", "stay"] }).notNull(),
  zoneName: text("zone_name").notNull(),
  address: text("address").notNull().default(""),
  note: text("note").notNull().default(""),
  subtotalKobo: bigint("subtotal_kobo", { mode: "number" }).notNull(),
  deliveryKobo: bigint("delivery_kobo", { mode: "number" }).notNull(),
  totalKobo: bigint("total_kobo", { mode: "number" }).notNull(),
  status: orderStatus("status").notNull().default("new"),
  payment: paymentStatus("payment").notNull().default("pending"),
  stockHeld: boolean("stock_held").notNull().default(true),
  needsReview: boolean("needs_review").notNull().default(false),
  /** Set only for stay bookings: check-in and check-out days. */
  stayFrom: date("stay_from"),
  stayTo: date("stay_to"),
  guests: integer("guests"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
}, (t) => [index("orders_status_idx").on(t.status)]);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  qty: integer("qty").notNull(),
  unitKobo: bigint("unit_kobo", { mode: "number" }).notNull(),
}, (t) => [index("order_items_order_idx").on(t.orderId)]);

/** Nights that cannot be booked: closed by the owner, or imported from another site's calendar. */
export const stayBlocks = pgTable("stay_blocks", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  fromDay: date("from_day").notNull(),
  toDay: date("to_day").notNull(),
  source: text("source", { enum: ["manual", "ical"] }).notNull().default("manual"),
  note: text("note").notNull().default(""),
}, (t) => [index("stay_blocks_product_idx").on(t.productId)]);
