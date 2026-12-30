DO $$ BEGIN CREATE TYPE "public"."video_status" AS ENUM('todo', 'recorded', 'rendered', 'ready'); EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "video_status" "video_status";--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "video_path" text;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "sound_name" text;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "sound_bpm" smallint;--> statement-breakpoint
UPDATE "social_posts" SET "video_status" = 'todo' WHERE "format" = 'reel' AND "production" IS NOT NULL AND "video_status" IS NULL;
