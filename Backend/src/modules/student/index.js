export {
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
} from "./controllers/studentController.js";
export { studentService } from "./services/studentService.js";
export { studentRoutes } from "./routes/studentRoutes.js";
export { studentSchemas } from "./validators/studentSchemas.js";
