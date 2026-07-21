import express from "express";
import {
	getStudentAttempts,
	getStudentCertificates,
	getStudentDashboard,
	getStudentProfile,
	getPracticalContent,
	getWrittenExam,
	submitPracticalStage,
	submitWrittenExam,
	updateStudentInstrument,
	updateStudentProfile,
} from "../controllers/studentController.js";
import { authMiddleware } from "../../../common/middleware/auth.js";
import { requireRole } from "../../../common/middleware/requireRole.js";
import { validateBody, validateParams } from "../../../common/middleware/validate.js";
import { studentSchemas } from "../validators/studentSchemas.js";

const router = express.Router();

router.use(authMiddleware, requireRole("student"));

router.get("/dashboard", getStudentDashboard);
router.get("/profile", getStudentProfile);
router.put(
	"/profile",
	validateBody(studentSchemas.updateProfile),
	updateStudentProfile,
);
router.patch(
	"/profile/instrument",
	validateBody(studentSchemas.updateInstrument),
	updateStudentInstrument,
);

router.get(
	"/exams/written/:cycle",
	validateParams(studentSchemas.writtenCycleParam),
	getWrittenExam,
);
router.post(
	"/exams/written/:cycle/submit",
	validateParams(studentSchemas.writtenCycleParam),
	validateBody(studentSchemas.submitWrittenExam),
	submitWrittenExam,
);

router.get("/exams/practical/content", getPracticalContent);

router.post(
	"/exams/practical/:stage/submit",
	validateParams(studentSchemas.practicalStageParam),
	validateBody(studentSchemas.submitPracticalStage),
	submitPracticalStage,
);

router.get("/attempts", getStudentAttempts);
router.get("/certificates", getStudentCertificates);

export { router as studentRoutes };


// arn:aws:iam::209197637925:user/AbhishekYadav
