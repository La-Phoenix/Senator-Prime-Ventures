CREATE TABLE "showroom_scenes" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"image" text NOT NULL,
	"visible" boolean DEFAULT true NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "showroom_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"scene_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"x" integer NOT NULL,
	"y" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "showroom_tags" ADD CONSTRAINT "showroom_tags_scene_id_showroom_scenes_id_fk" FOREIGN KEY ("scene_id") REFERENCES "public"."showroom_scenes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "showroom_tags" ADD CONSTRAINT "showroom_tags_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "showroom_tags_once" ON "showroom_tags" USING btree ("scene_id","product_id");