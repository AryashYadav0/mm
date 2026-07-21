import { v4 as uuidv4 } from "uuid";
import { sendEmail } from "../../../common/adapters/emailAdapter.js";
import { generatePdf } from "../../../common/adapters/pdfAdapter.js";
import { sendSms } from "../../../common/adapters/smsAdapter.js";
import {
  addClassroomAnnouncement,
  createAttendanceRecord,
  createClassroom,
  createExam,
  createNotification,
  createRubricWithCriteria,
  deleteClassroom,
  deleteExam,
  deleteRubric,
  getClassroomById,
  getExamById,
  getRubricById,
  listClassrooms,
  listExams,
  listRubrics,
  updateExam,
  updateRubricWithCriteria,
  updateUserMetadata,
} from "../../../common/repositories/domainRepository.js";
import { getSnapshot } from "../../../common/repositories/snapshotRepository.js";
import { ApiError } from "../../../common/utils/errors.js";

const toTitle = (value) =>
  String(value || "")
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((token) => token[0].toUpperCase() + token.slice(1))
    .join(" ");

const toCycleLabel = (cycle) => {
  const normalized = String(cycle || "").toUpperCase();
  if (normalized === "HALF_YEARLY") return "Half-Yearly";
  return toTitle(normalized);
};

const toCycleCode = (cycle) => {
  const normalized = String(cycle || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_");

  if (normalized === "QUARTERLY") return "QUARTERLY";
  if (normalized === "HALF_YEARLY") return "HALF_YEARLY";
  if (normalized === "YEARLY") return "YEARLY";
  return "MONTHLY";
};

const toExamTypeCode = (type) =>
  String(type || "").toUpperCase() === "PRACTICAL" ? "PRACTICAL" : "THEORY";

const toClassroomStatus = (statusCode) => {
  if (statusCode === "ACTIVE") return "Active";
  if (statusCode === "INACTIVE") return "Inactive";
  if (statusCode === "SETUP") return "Setup";
  return toTitle(statusCode || "ACTIVE");
};

const toExamStatus = (statusCode) => {
  if (statusCode === "ACTIVE") return "Scheduled";
  if (statusCode === "COMPLETED") return "Completed";
  return toTitle(statusCode || "ACTIVE");
};

const toRubricType = (value) => (String(value || "").toUpperCase() === "PRACTICAL" ? "Practical" : "Theory");

const mapClassroom = (row) => ({
  id: row.id,
  name: row.name,
  board: row.board,
  instrument: row.instrument,
  grade: row.grade,
  section: row.section,
  mode: row.mode,
  capacity: row.capacity,
  enrolled: row.enrolled,
  schedule: row.schedule,
  status: toClassroomStatus(row.status),
  materials: row.materials,
  avgAttendance: row.avgAttendance,
  nextClass: row.nextClass,
  announcements: row.announcements || [],
  recentAttendance: row.recentAttendance || [],
  students: row.studentsData || [],
});

const mapExam = (exam) => ({
  id: exam.id,
  title: exam.title,
  classId: exam.classroomId || null,
  className: exam.className,
  board: exam.board,
  type: exam.type === "PRACTICAL" ? "Practical" : "Theory",
  cycle: toCycleLabel(exam.cycle),
  date: exam.date,
  time: exam.time,
  duration: exam.duration,
  maxMarks: exam.maxMarks,
  rubricId: exam.rubricId,
  gradingMode: exam.gradingMode,
  status: toExamStatus(exam.status),
  totalStudents: exam.totalStudents,
  submitted: exam.submitted,
});

const mapRubric = (rubric) => ({
  id: rubric.id,
  name: rubric.name,
  type: toRubricType(rubric.type),
  criteria: (rubric.criteria || []).map((criterion) => ({
    id: criterion.id,
    name: criterion.name,
    weightage: criterion.weightage,
    description: criterion.description,
  })),
  createdOn: rubric.createdOn,
  lastUsed: rubric.lastUsed,
  usageCount: rubric.usageCount,
});

const getDashboardData = async () => (await getSnapshot("teacher_dashboard")) || {};

const getProfileData = async (actor = null) => {
  const profile = (await getSnapshot("teacher_profile")) || {};
  const profilePhoto = actor?.metadata?.profilePhoto || null;

  if (!profilePhoto) return profile;

  return {
    ...profile,
    profilePhoto,
    teacherInfo: {
      ...(profile.teacherInfo || {}),
      profilePhoto,
    },
  };
};

const updateProfilePhoto = async (actor, profilePhoto) => {
  if (!actor?.id) {
    throw new ApiError(401, "User session is required.");
  }

  await updateUserMetadata(actor.id, { profilePhoto });
  return { profilePhoto };
};

const getReportsData = async () => (await getSnapshot("teacher_reports")) || {};

const exportReportPdf = async (type) => {
  const reports = await getReportsData();
  const payload = reports[type] ?? reports;
  return generatePdf({
    filenamePrefix: `teacher-report-${String(type || "all")}`,
    title: `Teacher Report - ${toTitle(type || "all")}`,
    payload,
  });
};

const getClassrooms = async () => {
  const rows = await listClassrooms();
  return rows.map(mapClassroom);
};

const getClassroomDetails = async (id) => {
  const row = await getClassroomById(id);
  if (!row) {
    throw new ApiError(404, "Classroom not found.");
  }
  return mapClassroom(row);
};

const createClassroomRecord = async (payload) => {
  const id = payload.id || `CL-${Date.now().toString().slice(-6)}`;
  const created = await createClassroom({
    id,
    campusId: payload.campusId || null,
    name: payload.name,
    board: payload.board,
    instrument: payload.instrument,
    grade: payload.grade,
    section: payload.section,
    mode: payload.mode,
    capacity: payload.capacity,
    enrolled: payload.enrolled ?? 0,
    schedule: payload.schedule,
    status: payload.status || "ACTIVE",
    materials: payload.materials ?? 0,
    avgAttendance: payload.avgAttendance ?? 0,
    nextClass: payload.nextClass || null,
    announcements: [],
    recentAttendance: [],
    studentsData: [],
  });

  return mapClassroom(created);
};

const deleteClassroomRecord = async (id) => {
  await getClassroomDetails(id);
  await deleteClassroom(id);
  return { id, deleted: true };
};

const submitAttendance = async (classroomId, payload) => {
  await getClassroomDetails(classroomId);

  const dateLabel =
    payload.date ||
    new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
    });

  const record = {
    date: dateLabel,
    present: payload.present,
    absent: payload.absent,
    total: payload.total,
    takenBy: payload.takenBy || "Teacher",
  };

  const updated = await createAttendanceRecord(classroomId, record);
  return mapClassroom(updated);
};

const postAnnouncement = async (classroomId, payload) => {
  await getClassroomDetails(classroomId);

  const announcement = {
    id: Number(String(Date.now()).slice(-6)),
    message: payload.message,
    date:
      payload.date ||
      new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    type: payload.type || "general",
  };

  const updated = await addClassroomAnnouncement(classroomId, announcement);
  return mapClassroom(updated);
};

const getExams = async () => {
  const exams = await listExams();
  return exams.map(mapExam);
};

const createExamRecord = async (payload) => {
  const row = await createExam({
    id: payload.id || `EX-${Date.now().toString().slice(-6)}`,
    title: payload.title,
    classroomId: payload.classId || null,
    className: payload.className || null,
    board: payload.board || null,
    type: toExamTypeCode(payload.type),
    cycle: toCycleCode(payload.cycle),
    date: payload.date || null,
    time: payload.time || null,
    duration: payload.duration ?? null,
    maxMarks: payload.maxMarks ?? null,
    rubricId: payload.rubricId || null,
    gradingMode: payload.gradingMode || "Automatic",
    status: payload.status || "ACTIVE",
    totalStudents: payload.totalStudents ?? 0,
    submitted: payload.submitted ?? 0,
  });

  return mapExam(row);
};

const updateExamRecord = async (id, payload) => {
  const existing = await getExamById(id);
  if (!existing) {
    throw new ApiError(404, "Exam not found.");
  }

  const updated = await updateExam(id, {
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.classId !== undefined ? { classroomId: payload.classId || null } : {}),
    ...(payload.className !== undefined ? { className: payload.className || null } : {}),
    ...(payload.board !== undefined ? { board: payload.board || null } : {}),
    ...(payload.type !== undefined ? { type: toExamTypeCode(payload.type) } : {}),
    ...(payload.cycle !== undefined ? { cycle: toCycleCode(payload.cycle) } : {}),
    ...(payload.date !== undefined ? { date: payload.date || null } : {}),
    ...(payload.time !== undefined ? { time: payload.time || null } : {}),
    ...(payload.duration !== undefined ? { duration: payload.duration } : {}),
    ...(payload.maxMarks !== undefined ? { maxMarks: payload.maxMarks } : {}),
    ...(payload.rubricId !== undefined ? { rubricId: payload.rubricId || null } : {}),
    ...(payload.gradingMode !== undefined ? { gradingMode: payload.gradingMode } : {}),
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    ...(payload.totalStudents !== undefined ? { totalStudents: payload.totalStudents } : {}),
    ...(payload.submitted !== undefined ? { submitted: payload.submitted } : {}),
  });

  return mapExam(updated);
};

const deleteExamRecord = async (id) => {
  const existing = await getExamById(id);
  if (!existing) {
    throw new ApiError(404, "Exam not found.");
  }

  await deleteExam(id);
  return { id, deleted: true };
};

const getRubrics = async () => {
  const rubrics = await listRubrics();
  return rubrics.map(mapRubric);
};

const createRubricRecord = async (payload) => {
  const created = await createRubricWithCriteria({
    id: payload.id || `RB-${Date.now().toString().slice(-6)}`,
    name: payload.name,
    type: toExamTypeCode(payload.type),
    createdOn:
      payload.createdOn ||
      new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    lastUsed: payload.lastUsed || "-",
    usageCount: payload.usageCount ?? 0,
    criteria: {
      create: (payload.criteria || []).map((criterion) => ({
        name: criterion.name,
        weightage: criterion.weightage,
        description: criterion.description,
      })),
    },
  });

  return mapRubric(created);
};

const updateRubricRecord = async (id, payload) => {
  const existing = await getRubricById(id);
  if (!existing) {
    throw new ApiError(404, "Rubric not found.");
  }

  const updated = await updateRubricWithCriteria(id, {
    ...(payload.name !== undefined ? { name: payload.name } : {}),
    ...(payload.type !== undefined ? { type: toExamTypeCode(payload.type) } : {}),
    ...(payload.createdOn !== undefined ? { createdOn: payload.createdOn } : {}),
    ...(payload.lastUsed !== undefined ? { lastUsed: payload.lastUsed } : {}),
    ...(payload.usageCount !== undefined ? { usageCount: payload.usageCount } : {}),
    ...(payload.criteria
      ? {
          criteria: payload.criteria.map((criterion) => ({
            name: criterion.name,
            weightage: criterion.weightage,
            description: criterion.description,
          })),
        }
      : {}),
  });

  return mapRubric(updated);
};

const deleteRubricRecord = async (id) => {
  const existing = await getRubricById(id);
  if (!existing) {
    throw new ApiError(404, "Rubric not found.");
  }

  await deleteRubric(id);
  return { id, deleted: true };
};

const sendNotificationRecord = async (payload, actor) => {
  const channel = payload.channel || "In-App";
  const notification = await createNotification({
    id: uuidv4(),
    type: payload.type || "general",
    message: payload.message,
    target: payload.target,
    channel,
    sentOn:
      payload.sentOn ||
      new Date().toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    targetUserId: payload.targetUserId || null,
    metadata: {
      initiatedBy: actor?.id || null,
      initiatedByName: actor?.displayName || null,
    },
  });

  const dispatchResults = [];
  const normalizedChannel = String(channel).toLowerCase();

  if (normalizedChannel.includes("email") && payload.toEmail) {
    dispatchResults.push(
      await sendEmail({
        to: payload.toEmail,
        subject: payload.subject || "Music Masters Notification",
        body: payload.message,
      }),
    );
  }

  if (normalizedChannel.includes("sms") && payload.toPhone) {
    dispatchResults.push(
      await sendSms({
        to: payload.toPhone,
        message: payload.message,
      }),
    );
  }

  return {
    notification: {
      id: notification.id,
      type: notification.type,
      message: notification.message,
      target: notification.target,
      channel: notification.channel,
      sentOn: notification.sentOn,
    },
    dispatchResults,
  };
};

export {
  createClassroomRecord,
  deleteClassroomRecord,
  createExamRecord,
  createRubricRecord,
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
};
