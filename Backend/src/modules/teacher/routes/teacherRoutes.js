import { Router } from "express";
import {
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
} from "../controllers/teacherController.js";
import { authMiddleware } from "../../../common/middleware/auth.js";
import { requireRole } from "../../../common/middleware/requireRole.js";
import { validateBody, validateParams, validateQuery } from "../../../common/middleware/validate.js";
import { asyncHandler } from "../../../common/utils/asyncHandler.js";
import {
  announcementSchema,
  attendanceSchema,
  classroomIdParamSchema,
  createClassroomSchema,
  createExamSchema,
  createRubricSchema,
  examIdParamSchema,
  profilePhotoSchema,
  reportExportQuerySchema,
  rubricIdParamSchema,
  sendNotificationSchema,
  updateExamSchema,
  updateRubricSchema,
} from "../validators/teacherSchemas.js";

const teacherRouter = Router();

teacherRouter.use(authMiddleware, requireRole("teacher"));

teacherRouter.get("/dashboard", asyncHandler(teacherDashboardController));
teacherRouter.get("/profile", asyncHandler(teacherProfileController));
teacherRouter.patch(
  "/profile/photo",
  validateBody(profilePhotoSchema),
  asyncHandler(teacherProfilePhotoController),
);

teacherRouter.get("/classrooms", asyncHandler(teacherClassroomsController));
teacherRouter.post(
  "/classrooms",
  validateBody(createClassroomSchema),
  asyncHandler(teacherCreateClassroomController),
);
teacherRouter.get(
  "/classrooms/:id",
  validateParams(classroomIdParamSchema),
  asyncHandler(teacherClassroomDetailController),
);
teacherRouter.delete(
  "/classrooms/:id",
  validateParams(classroomIdParamSchema),
  asyncHandler(teacherDeleteClassroomController),
);
teacherRouter.post(
  "/classrooms/:id/attendance",
  validateParams(classroomIdParamSchema),
  validateBody(attendanceSchema),
  asyncHandler(teacherAttendanceController),
);
teacherRouter.post(
  "/classrooms/:id/announcements",
  validateParams(classroomIdParamSchema),
  validateBody(announcementSchema),
  asyncHandler(teacherAnnouncementController),
);

teacherRouter.get("/exams", asyncHandler(teacherExamsController));
teacherRouter.post(
  "/exams",
  validateBody(createExamSchema),
  asyncHandler(teacherCreateExamController),
);
teacherRouter.patch(
  "/exams/:id",
  validateParams(examIdParamSchema),
  validateBody(updateExamSchema),
  asyncHandler(teacherUpdateExamController),
);
teacherRouter.delete(
  "/exams/:id",
  validateParams(examIdParamSchema),
  asyncHandler(teacherDeleteExamController),
);

teacherRouter.get("/rubrics", asyncHandler(teacherRubricsController));
teacherRouter.post(
  "/rubrics",
  validateBody(createRubricSchema),
  asyncHandler(teacherCreateRubricController),
);
teacherRouter.patch(
  "/rubrics/:id",
  validateParams(rubricIdParamSchema),
  validateBody(updateRubricSchema),
  asyncHandler(teacherUpdateRubricController),
);
teacherRouter.delete(
  "/rubrics/:id",
  validateParams(rubricIdParamSchema),
  asyncHandler(teacherDeleteRubricController),
);

teacherRouter.post(
  "/notifications/send",
  validateBody(sendNotificationSchema),
  asyncHandler(teacherSendNotificationController),
);

teacherRouter.get("/reports/summary", asyncHandler(teacherReportsController));
teacherRouter.get(
  "/reports/export",
  validateQuery(reportExportQuerySchema),
  asyncHandler(teacherExportReportController),
);

export { teacherRouter };
