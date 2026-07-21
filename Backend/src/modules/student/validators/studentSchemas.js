import { z } from "zod";

export const studentSchemas = {
	updateProfile: z
		.object({
			name: z.string().trim().min(2).max(100).optional(),
			email: z.string().trim().email().optional(),
		})
		.refine((body) => Object.keys(body).length > 0, {
			message: "At least one profile field is required.",
		}),

	updateInstrument: z.object({
		instrument: z.string().trim().min(2).max(60),
	}),

	writtenCycleParam: z.object({
		cycle: z
			.string()
			.trim()
			.regex(
				/^(monthly|quarterly|half[-_ ]?yearly|yearly)$/i,
				"Invalid cycle value.",
			),
	}),

	practicalStageParam: z.object({
		stage: z
			.string()
			.trim()
			.regex(/^stage[123]$/i, "Invalid stage value."),
	}),

	submitWrittenExam: z.object({
		answers: z.record(z.any()).optional().default({}),
	}),

	submitPracticalStage: z.object({
		payload: z.record(z.any()).optional().default({}),
	}),
};
