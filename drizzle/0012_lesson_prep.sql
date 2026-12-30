CREATE TYPE "public"."prep_status" AS ENUM('none', 'generating', 'ready', 'failed');--> statement-breakpoint
CREATE TABLE "program_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"grammar" text DEFAULT '' NOT NULL,
	"theme" text DEFAULT '' NOT NULL,
	"output" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"lesson_id" uuid,
	"done_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "plan_md" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "rationale_md" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "prep_status" "prep_status" DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "prep_report" jsonb;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "lesson_weekday" smallint;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "lesson_time" text;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "profile" jsonb;--> statement-breakpoint
ALTER TABLE "program_steps" ADD CONSTRAINT "program_steps_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_steps" ADD CONSTRAINT "program_steps_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "program_steps_student_position_idx" ON "program_steps" USING btree ("student_id","position");