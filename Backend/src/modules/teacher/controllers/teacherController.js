import {
  createClassroomRecord,
  createExamRecord,
  createRubricRecord,
  deleteClassroomRecord,
  deleteExamRecord,
  deleteRubricRecord,
  exportReportPdf,
  getClassroomDetails,
  getClassrooms,
  getDashboardData,
  getExams,
  getProfileData,
  getReportsData,
  getRubrics,
  postAnnouncement,
  sendNotificationRecord,
  submitAttendance,
  updateExamRecord,
  updateProfilePhoto,
  updateRubricRecord,
} from "../services/teacherService.js";
import { sendSuccess } from "../../../common/utils/http.js";

const teacherDashboardController = async (_, res) => {
  const data = await getDashboardData();
  sendSuccess(res, data);
};

const teacherProfileController = async (req, res) => {
  const data = await getProfileData(req.user);
  sendSuccess(res, data);
};

const teacherProfilePhotoController = async (req, res) => {
  const data = await updateProfilePhoto(req.user, req.validatedBody.profilePhoto);
  sendSuccess(res, data);
};

const teacherReportsController = async (_, res) => {
  const data = await getReportsData();
  sendSuccess(res, data);
};

const teacherExportReportController = async (req, res) => {
  const data = await exportReportPdf(req.validatedQuery.type || "all");
  sendSuccess(res, data);
};

const teacherClassroomsController = async (_, res) => {
  const data = await getClassrooms();
  sendSuccess(res, data);
};

const teacherClassroomDetailController = async (req, res) => {
  const data = await getClassroomDetails(req.validatedParams.id);
  sendSuccess(res, data);
};

const teacherCreateClassroomController = async (req, res) => {
  const data = await createClassroomRecord(req.validatedBody);
  sendSuccess(res, data, 201);
};

const teacherDeleteClassroomController = async (req, res) => {
  const data = await deleteClassroomRecord(req.validatedParams.id);
  sendSuccess(res, data);
};

const teacherAttendanceController = async (req, res) => {
  const data = await submitAttendance(req.validatedParams.id, req.validatedBody);
  sendSuccess(res, data);
};

const teacherAnnouncementController = async (req, res) => {
  const data = await postAnnouncement(req.validatedParams.id, req.validatedBody);
  sendSuccess(res, data);
};

const teacherExamsController = async (_, res) => {
  const data = await getExams();
  sendSuccess(res, data);
};

const teacherCreateExamController = async (req, res) => {
  const data = await createExamRecord(req.validatedBody);
  sendSuccess(res, data, 201);
};

const teacherUpdateExamController = async (req, res) => {
  const data = await updateExamRecord(req.validatedParams.id, req.validatedBody);
  sendSuccess(res, data);
};

const teacherDeleteExamController = async (req, res) => {
  const data = await deleteExamRecord(req.validatedParams.id);
  sendSuccess(res, data);
};

const teacherRubricsController = async (_, res) => {
  const data = await getRubrics();
  sendSuccess(res, data);
};

const teacherCreateRubricController = async (req, res) => {
  const data = await createRubricRecord(req.validatedBody);
  sendSuccess(res, data, 201);
};

const teacherUpdateRubricController = async (req, res) => {
  const data = await updateRubricRecord(req.validatedParams.id, req.validatedBody);
  sendSuccess(res, data);
};

const teacherDeleteRubricController = async (req, res) => {
  const data = await deleteRubricRecord(req.validatedParams.id);
  sendSuccess(res, data);
};

const teacherSendNotificationController = async (req, res) => {
  const data = await sendNotificationRecord(req.validatedBody, req.user);
  sendSuccess(res, data, 201);
};

export {
  teacherAnnouncementController,
  teacherAttendanceController,
  teacherClassroomDetailController,
  teacherClassroomsController,
  teacherCreateClassroomController,
  teacherCreateExamController,
  teacherCreateRubricController,
  teacherDashboardController,
  teacherDeleteClassroomController,
  teacherDeleteExamController,
  teacherDeleteRubricController,
  teacherExamsController,
  teacherExportReportController,
  teacherProfileController,
  teacherProfilePhotoController,
  teacherReportsController,
  teacherRubricsController,
  teacherSendNotificationController,
  teacherUpdateExamController,
  teacherUpdateRubricController,
};
