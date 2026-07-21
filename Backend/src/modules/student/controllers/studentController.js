import { studentService } from "../services/studentService.js";
import { asyncHandler } from "../../../common/utils/asyncHandler.js";
import { sendSuccess } from "../../../common/utils/http.js";

export const getStudentProfile = asyncHandler(async (req, res) => {
	const studentId = req.user.id;
	const profile = await studentService.getStudentProfile(studentId);
	sendSuccess(res, profile);
});

export const getStudentDashboard = asyncHandler(async (req, res) => {
	const dashboard = await studentService.getStudentDashboard(req.user.id);
	sendSuccess(res, dashboard);
});

export const updateStudentProfile = asyncHandler(async (req, res) => {
	const studentId = req.user.id;
	const updates = req.validatedBody;
	const updatedProfile = await studentService.updateStudentProfile(
		studentId,
		updates,
	);
	sendSuccess(res, updatedProfile);
});

export const updateStudentInstrument = asyncHandler(async (req, res) => {
	const updatedProfile = await studentService.updateStudentProfile(
		req.user.id,
		{
			instrument: req.validatedBody.instrument,
		},
	);

	sendSuccess(res, updatedProfile);
});

export const getWrittenExam = asyncHandler(async (req, res) => {
	const exam = await studentService.getWrittenExam(
		req.user.id,
		req.validatedParams.cycle,
	);
	sendSuccess(res, exam);
});

export const getPracticalContent = asyncHandler(async (req, res) => {
	const content = await studentService.getPracticalContent(req.user.id);
	sendSuccess(res, content);
});

export const submitWrittenExam = asyncHandler(async (req, res) => {
	const result = await studentService.submitWrittenExam(
		req.user.id,
		req.validatedParams.cycle,
		req.validatedBody.answers,
	);

	sendSuccess(res, result);
});

export const submitPracticalStage = asyncHandler(async (req, res) => {
	const result = await studentService.submitPracticalStage(
		req.user.id,
		req.validatedParams.stage,
		req.validatedBody.payload,
	);

	sendSuccess(res, result);
});

export const getStudentAttempts = asyncHandler(async (req, res) => {
	const attempts = await studentService.getStudentAttempts(req.user.id);
	sendSuccess(res, attempts);
});

export const getStudentCertificates = asyncHandler(async (req, res) => {
	const certificates = await studentService.getStudentCertificates(req.user.id);
	sendSuccess(res, certificates);
});
