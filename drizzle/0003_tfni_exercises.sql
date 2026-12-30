ALTER TYPE "public"."exercise_type" ADD VALUE 'tfni';--> statement-breakpoint
ALTER TABLE "exercises" ADD COLUMN "context" text;