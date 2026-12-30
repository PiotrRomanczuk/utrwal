ALTER TYPE "public"."exercise_type" ADD VALUE 'mc';--> statement-breakpoint
ALTER TABLE "exercises" ADD COLUMN "options" text[] DEFAULT '{}' NOT NULL;