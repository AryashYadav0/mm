-- Normalize exam attempt result storage away from JSON blobs.

CREATE TABLE "ExamAttemptSectionScore" (
	"id" TEXT NOT NULL,
	"attemptId" TEXT NOT NULL,
	"section" TEXT NOT NULL,
	"correct" INTEGER NOT NULL,
	"total" INTEGER NOT NULL,
	"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
	"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

	CONSTRAINT "ExamAttemptSectionScore_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExamAttemptSectionScore_attemptId_section_key" ON "ExamAttemptSectionScore"("attemptId", "section");
CREATE INDEX "ExamAttemptSectionScore_attemptId_idx" ON "ExamAttemptSectionScore"("attemptId");

ALTER TABLE "ExamAttemptSectionScore"
	ADD CONSTRAINT "ExamAttemptSectionScore_attemptId_fkey"
	FOREIGN KEY ("attemptId") REFERENCES "ExamAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ExamAnswer"
	ADD COLUMN "answerKind" TEXT,
	ADD COLUMN "answerText" TEXT,
	ADD COLUMN "answerItems" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
	ADD COLUMN "answerX" DOUBLE PRECISION,
	ADD COLUMN "answerY" DOUBLE PRECISION;

UPDATE "ExamAnswer"
SET
	"answerKind" = COALESCE(
		CASE WHEN jsonb_typeof("answer") = 'array' THEN 'array' END,
		CASE WHEN jsonb_typeof("answer") = 'object' THEN 'object' END,
		CASE WHEN jsonb_typeof("answer") IN ('string', 'number', 'boolean') THEN jsonb_typeof("answer") END,
		"answerKind"
	),
	"answerText" = CASE
		WHEN jsonb_typeof("answer") = 'string' THEN "answer" #>> '{}'
		WHEN jsonb_typeof("answer") IN ('number', 'boolean') THEN "answer"::text
		WHEN jsonb_typeof("answer") = 'object' THEN COALESCE(
			"answer"->>'answerText',
			"answer"->>'answerLabel',
			"answer"->>'answerKey',
			"answer"->>'value',
			"answer"->>'text'
		)
		ELSE "answerText"
	END,
	"answerItems" = CASE
		WHEN jsonb_typeof("answer") = 'array' THEN ARRAY(
			SELECT jsonb_array_elements_text("answer")
		)
		ELSE COALESCE("answerItems", ARRAY[]::TEXT[])
	END,
	"answerX" = CASE
		WHEN jsonb_typeof("answer") = 'object' THEN COALESCE(
			("answer"->>'droppedX')::double precision,
			("answer"->>'normalizedX')::double precision,
			("answer"->>'x')::double precision,
			("answer"->>'xPercent')::double precision
		)
		ELSE "answerX"
	END,
	"answerY" = CASE
		WHEN jsonb_typeof("answer") = 'object' THEN COALESCE(
			("answer"->>'droppedY')::double precision,
			("answer"->>'normalizedY')::double precision,
			("answer"->>'y')::double precision,
			("answer"->>'yPercent')::double precision
		)
		ELSE "answerY"
	END;

ALTER TABLE "ExamAnswer"
	DROP COLUMN "answer",
	DROP COLUMN "metadata";

INSERT INTO "ExamAttemptSectionScore" (
	"id",
	"attemptId",
	"section",
	"correct",
	"total",
	"createdAt",
	"updatedAt"
)
SELECT
	'esc_' || md5(CONCAT(attempt."id", ':', section_entry.key)),
	attempt."id",
	section_entry.key,
	COALESCE((section_entry.value ->> 'correct')::integer, 0),
	COALESCE((section_entry.value ->> 'total')::integer, 0),
	CURRENT_TIMESTAMP,
	CURRENT_TIMESTAMP
FROM "ExamAttempt" AS attempt
CROSS JOIN LATERAL jsonb_each(COALESCE(attempt."sectionScores", '{}'::jsonb)) AS section_entry(key, value)
WHERE jsonb_typeof(COALESCE(attempt."sectionScores", '{}'::jsonb)) = 'object';

ALTER TABLE "ExamAttempt"
	DROP COLUMN "sectionScores",
	DROP COLUMN "answers";
