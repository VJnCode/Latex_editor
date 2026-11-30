CREATE TABLE "equation_revisions" (
	"id" varchar(21) PRIMARY KEY NOT NULL,
	"equation_id" varchar(21) NOT NULL,
	"version" integer NOT NULL,
	"title" varchar(120) NOT NULL,
	"latex" text NOT NULL,
	"display_mode" boolean NOT NULL,
	"message" varchar(200),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "equation_revisions" ADD CONSTRAINT "equation_revisions_equation_id_equations_id_fk" FOREIGN KEY ("equation_id") REFERENCES "public"."equations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "equation_revisions_equation_version_idx" ON "equation_revisions" USING btree ("equation_id","version");--> statement-breakpoint
-- Backfill: every existing equation starts its history at version 1.
INSERT INTO "equation_revisions" ("id", "equation_id", "version", "title", "latex", "display_mode", "message", "created_at")
SELECT left(md5("id" || random()::text), 12), "id", 1, "title", "latex", "display_mode", 'Created', "updated_at"
FROM "equations";
