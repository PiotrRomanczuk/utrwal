CREATE TYPE "public"."track" AS ENUM('general', 'e8', 'matura-p', 'matura-r', 'cambridge-a2', 'cambridge-b1', 'cambridge-b2', 'cambridge-c1');--> statement-breakpoint
CREATE TYPE "public"."cefr_level" AS ENUM('A1', 'A2', 'B1', 'B2', 'C1', 'C2');--> statement-breakpoint
CREATE TYPE "public"."skill" AS ENUM('grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking');--> statement-breakpoint
CREATE TABLE "student_levels" (
	"student_id" uuid NOT NULL,
	"skill" "skill" NOT NULL,
	"level" "cefr_level" NOT NULL,
	CONSTRAINT "student_levels_student_id_skill_pk" PRIMARY KEY("student_id","skill")
);
--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "track" "track" DEFAULT 'general' NOT NULL;--> statement-breakpoint
ALTER TABLE "student_levels" ADD CONSTRAINT "student_levels_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Data (LN-16): students with a matura date are on the extended-matura track, which keeps their matura book on.
UPDATE "students" SET "track" = 'matura-r' WHERE "exam_date" IS NOT NULL;--> statement-breakpoint
-- The old free-text level becomes the level of every skill: the first CEFR level in it ("B1", " b2 ", "B1/B2" → B1).
INSERT INTO "student_levels" ("student_id", "skill", "level")
SELECT s."id", k."skill", substring(upper(s."level") from '(A1|A2|B1|B2|C1|C2)')::"cefr_level"
FROM "students" s
CROSS JOIN unnest(enum_range(NULL::"skill")) AS k("skill")
WHERE substring(upper(s."level") from '(A1|A2|B1|B2|C1|C2)') IS NOT NULL
ON CONFLICT DO NOTHING;
