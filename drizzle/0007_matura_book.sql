CREATE TYPE "public"."matura_format" AS ENUM('mc_text', 'wordform', 'open_cloze', 'transform', 'gramm', 'translate', 'lexset');--> statement-breakpoint
CREATE TYPE "public"."matura_mode" AS ENUM('practice', 'sheet');--> statement-breakpoint
CREATE TYPE "public"."matura_track" AS ENUM('G', 'S', 'R', 'P');--> statement-breakpoint
CREATE TYPE "public"."matura_verdict" AS ENUM('ok', 'spelling', 'bad', 'over');--> statement-breakpoint
CREATE TYPE "public"."matura_unit_status" AS ENUM('new', 'lesson', 'practice', 'mastered', 'review');--> statement-breakpoint
CREATE TABLE "matura_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"answer" text NOT NULL,
	"verdict" "matura_verdict" NOT NULL,
	"mode" "matura_mode" DEFAULT 'practice' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "matura_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unit_id" text NOT NULL,
	"format" "matura_format" NOT NULL,
	"sheet" text,
	"task" text,
	"number" text,
	"stem" text NOT NULL,
	"source_sentence" text,
	"keyword" text,
	"words" text[] DEFAULT '{}' NOT NULL,
	"pl_fragment" text,
	"accepted" text[] NOT NULL,
	"rejected" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"rule" text DEFAULT '' NOT NULL,
	"word_limit" integer,
	"national_pct" integer,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "matura_progress" (
	"student_id" uuid NOT NULL,
	"unit_id" text NOT NULL,
	"status" "matura_unit_status" DEFAULT 'new' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "matura_progress_student_id_unit_id_pk" PRIMARY KEY("student_id","unit_id")
);
--> statement-breakpoint
CREATE TABLE "matura_units" (
	"id" text PRIMARY KEY NOT NULL,
	"track" "matura_track" NOT NULL,
	"title" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"cheatsheet_md" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "exam_date" date;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "has_dyslexia" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "matura_attempts" ADD CONSTRAINT "matura_attempts_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matura_attempts" ADD CONSTRAINT "matura_attempts_item_id_matura_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."matura_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matura_items" ADD CONSTRAINT "matura_items_unit_id_matura_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."matura_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matura_progress" ADD CONSTRAINT "matura_progress_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matura_progress" ADD CONSTRAINT "matura_progress_unit_id_matura_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."matura_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "matura_attempts_student_idx" ON "matura_attempts" USING btree ("student_id","created_at");--> statement-breakpoint
CREATE INDEX "matura_items_unit_idx" ON "matura_items" USING btree ("unit_id");--> statement-breakpoint
CREATE INDEX "matura_items_sheet_idx" ON "matura_items" USING btree ("sheet","task");