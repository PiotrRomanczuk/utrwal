CREATE TABLE "vocab_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"headword" text NOT NULL,
	"pos" text NOT NULL,
	"level" "cefr_level" NOT NULL,
	"pl" text NOT NULL,
	"examples" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"collocations" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"family" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"source" text NOT NULL,
	"exam_count" integer DEFAULT 0 NOT NULL,
	"is_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vocab_entries_headword_pos_unique" UNIQUE("headword","pos")
);
--> statement-breakpoint
CREATE INDEX "vocab_entries_level_idx" ON "vocab_entries" USING btree ("level");