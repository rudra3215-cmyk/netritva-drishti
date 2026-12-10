ALTER TABLE "pipeline_runs" ADD COLUMN "trigger" text DEFAULT 'admin' NOT NULL;--> statement-breakpoint
ALTER TABLE "sources" ADD COLUMN "seat_match" real;--> statement-breakpoint
ALTER TABLE "sources" ADD COLUMN "classified_at" timestamp with time zone;