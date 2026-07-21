-- Normalize array-shaped JSONB columns to native PostgreSQL text arrays.

CREATE OR REPLACE FUNCTION "_jsonb_text_array"(value JSONB)
RETURNS TEXT[]
LANGUAGE SQL
IMMUTABLE
AS $$
	SELECT COALESCE(
		ARRAY(
			SELECT jsonb_array_elements_text(
				CASE
					WHEN jsonb_typeof(value) = 'array' THEN value
					ELSE '[]'::JSONB
				END
			)
		),
		ARRAY[]::TEXT[]
	);
$$;

ALTER TABLE "Role"
	ALTER COLUMN "permissions" TYPE TEXT[]
	USING "_jsonb_text_array"("permissions");

ALTER TABLE "Campus"
	ALTER COLUMN "curriculum" TYPE TEXT[]
	USING "_jsonb_text_array"("curriculum");

ALTER TABLE "Curriculum"
	ALTER COLUMN "topics" TYPE TEXT[]
	USING "_jsonb_text_array"("topics"),
	ALTER COLUMN "resources" TYPE TEXT[]
	USING "_jsonb_text_array"("resources");

ALTER TABLE "Question"
	ALTER COLUMN "options" TYPE TEXT[]
	USING "_jsonb_text_array"("options"),
	ALTER COLUMN "items" TYPE TEXT[]
	USING "_jsonb_text_array"("items"),
	ALTER COLUMN "correctOrder" TYPE TEXT[]
	USING "_jsonb_text_array"("correctOrder");

ALTER TABLE "SubscriptionPlan"
	ALTER COLUMN "features" TYPE TEXT[]
	USING "_jsonb_text_array"("features");

ALTER TABLE "TeacherAllocation"
	ALTER COLUMN "classes" TYPE TEXT[]
	USING "_jsonb_text_array"("classes");

DROP FUNCTION "_jsonb_text_array"(JSONB);
