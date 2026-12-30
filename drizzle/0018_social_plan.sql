ALTER TABLE "social_posts" ADD COLUMN "platforms" text[] DEFAULT '{"instagram"}' NOT NULL;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN "series" text;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN "caption_short" text;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN "production" jsonb;