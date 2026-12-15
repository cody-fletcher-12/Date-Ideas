ALTER TABLE "idea" ADD COLUMN "list" text DEFAULT 'jar' NOT NULL;--> statement-breakpoint
ALTER TABLE "idea" ADD CONSTRAINT "idea_list_check" CHECK ("idea"."list" in ('jar','bucket'));