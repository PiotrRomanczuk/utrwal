ALTER TABLE "subscribers" ADD COLUMN "utm_source" text;--> statement-breakpoint
ALTER TABLE "subscribers" ADD COLUMN "utm_medium" text;--> statement-breakpoint
ALTER TABLE "subscribers" ADD COLUMN "utm_campaign" text;--> statement-breakpoint
ALTER TABLE "subscribers" ADD COLUMN "unsubscribe_token" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "subscribers" ADD CONSTRAINT "subscribers_unsubscribe_token_unique" UNIQUE("unsubscribe_token");