ALTER TABLE "films" ADD COLUMN "approved_by" uuid;--> statement-breakpoint
ALTER TABLE "films" ADD COLUMN "approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "films" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "films" ADD COLUMN "issue_id" uuid;--> statement-breakpoint
ALTER TABLE "films" ADD COLUMN "source_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "native_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "edit_history" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "screen_plays" ADD COLUMN "scheduled_by" uuid;--> statement-breakpoint
ALTER TABLE "films" ADD CONSTRAINT "films_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "films" ADD CONSTRAINT "films_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "screen_plays" ADD CONSTRAINT "screen_plays_scheduled_by_users_id_fk" FOREIGN KEY ("scheduled_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "screen_plays_slot" ON "screen_plays" USING btree ("screen_id","play_date","slot");