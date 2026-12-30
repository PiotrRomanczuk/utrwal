CREATE TYPE "public"."hashtag_status" AS ENUM('kandydat', 'aktywny', 'wycofany');--> statement-breakpoint
CREATE TABLE "social_hashtags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tag" text NOT NULL,
	"platform" text NOT NULL,
	"layer" text NOT NULL,
	"series" text,
	"keywords" text[] DEFAULT '{}' NOT NULL,
	"status" "hashtag_status" DEFAULT 'kandydat' NOT NULL,
	"posts_count" bigint,
	"views_count" bigint,
	"measured_at" timestamp with time zone,
	"source" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "social_hashtags_tag_platform" UNIQUE("tag","platform")
);
--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN "hashtags_short" text[] DEFAULT '{}' NOT NULL;