ALTER TABLE "subscribers" ADD COLUMN "confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "subscribers" ADD COLUMN "confirm_sent_at" timestamp with time zone;--> statement-breakpoint
-- Sign-ups from before the double opt-in gave consent with the checkbox; they stay on the list as confirmed.
UPDATE "subscribers" SET "confirmed_at" = "consent_at" WHERE "confirmed_at" IS NULL;