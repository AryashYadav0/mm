import { Prisma, prisma } from "../lib/prisma.js";

const serializeExamAnswer = (answer) => {
  if (Array.isArray(answer)) {
    return {
      answerKind: "array",
      answerText: null,
      answerItems: answer.map((item) => String(item)),
      answerX: null,
      answerY: null,
    };
  }

  if (answer && typeof answer === "object") {
    return {
      answerKind: "object",
      answerText:
        typeof answer.answerText === "string"
          ? answer.answerText
          : typeof answer.answerLabel === "string"
            ? answer.answerLabel
            : typeof answer.answerKey === "string"
              ? answer.answerKey
              : null,
      answerItems: [],
      answerX:
        Number.isFinite(Number(answer.droppedX))
          ? Number(answer.droppedX)
          : Number.isFinite(Number(answer.x))
            ? Number(answer.x)
            : null,
      answerY:
        Number.isFinite(Number(answer.droppedY))
          ? Number(answer.droppedY)
          : Number.isFinite(Number(answer.y))
            ? Number(answer.y)
            : null,
    };
  }

  if (typeof answer === "number") {
    return {
      answerKind: "number",
      answerText: String(answer),
      answerItems: [],
      answerX: null,
      answerY: null,
    };
  }

  if (typeof answer === "string") {
    return {
      answerKind: "string",
      answerText: answer,
      answerItems: [],
      answerX: null,
      answerY: null,
    };
  }

  return {
    answerKind: null,
    answerText: null,
    answerItems: [],
    answerX: null,
    answerY: null,
  };
};

const getMonthlyQuestions = () =>
  prisma.question.findMany({
    where: { type: { in: ["mcq", "drag-drop", "descriptive"] } },
    orderBy: { createdAt: "asc" },
  });

const createExamAttempt = (data) => prisma.examAttempt.create({ data });

const createExamAnswers = async (attemptId, answers, correctnessByQuestionId = {}) => {
  const payload = Object.entries(answers).map(([questionId, answer]) => ({
    attemptId,
    questionId: String(questionId),
    questionRef: String(questionId),
    ...serializeExamAnswer(answer),
    isCorrect: Boolean(correctnessByQuestionId[String(questionId)]),
  }));

  if (payload.length === 0) return null;
  return prisma.examAnswer.createMany({ data: payload });
};

const updateStudentInstrument = async (userId, instrument) => {
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { metadata: true },
  });

  return prisma.user.update({
    where: { id: userId },
    data: {
      metadata: {
        ...(current?.metadata || {}),
        instrument,
      },
    },
  });
};

const updateUserMetadata = async (userId, metadataPatch) => {
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { metadata: true },
  });

  return prisma.user.update({
    where: { id: userId },
    data: {
      metadata: {
        ...(current?.metadata || {}),
        ...metadataPatch,
      },
    },
  });
};

const getStudentAttempts = (userId) =>
  prisma.examAttempt.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

const getStudentPracticalAttempts = (userId) =>
  prisma.practicalAttempt.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

const getStudentCertificates = (userId) =>
  prisma.certificate.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

const getPracticalProgress = (userId) =>
  prisma.practicalStageProgress.findMany({
    where: { userId },
    orderBy: { stage: "asc" },
  });

const upsertPracticalProgress = (userId, stage, data) =>
  prisma.practicalStageProgress.upsert({
    where: {
      userId_stage: { userId, stage },
    },
    update: data,
    create: {
      userId,
      stage,
      ...data,
    },
  });

const createPracticalAttempt = (data) => prisma.practicalAttempt.create({ data });

const listClassrooms = () =>
  prisma.classroom.findMany({
    orderBy: { name: "asc" },
  });

const getClassroomById = (id) => prisma.classroom.findUnique({ where: { id } });

const createClassroom = (data) => prisma.classroom.create({ data });

const deleteClassroom = (id) =>
  prisma.$transaction(async (tx) => {
    await tx.exam.updateMany({
      where: { classroomId: id },
      data: { classroomId: null },
    });
    await tx.material.updateMany({
      where: { classroomId: id },
      data: { classroomId: null },
    });
    await tx.enrollment.deleteMany({ where: { classroomId: id } });
    await tx.classroom.delete({ where: { id } });
  });

const listExams = async () =>
  prisma.$queryRaw`
    SELECT
      "id",
      "title",
      "classroomId",
      "className",
      "board",
      "type",
      "cycle",
      "date",
      "time",
      "duration",
      "maxMarks",
      "rubricId",
      "gradingMode",
      "status",
      "totalStudents",
      "submitted",
      "metadata",
      "createdAt",
      "updatedAt"
    FROM "Exam"
    ORDER BY "createdAt" ASC, "id" ASC;
  `;

const getExamById = async (id) => {
  const rows = await prisma.$queryRaw`
    SELECT
      "id",
      "title",
      "classroomId",
      "className",
      "board",
      "type",
      "cycle",
      "date",
      "time",
      "duration",
      "maxMarks",
      "rubricId",
      "gradingMode",
      "status",
      "totalStudents",
      "submitted",
      "metadata",
      "createdAt",
      "updatedAt"
    FROM "Exam"
    WHERE "id" = ${id}
    LIMIT 1;
  `;

  return rows[0] || null;
};

const createExam = async (data) => {
  const rows = await prisma.$queryRaw`
    INSERT INTO "Exam" (
      "id",
      "title",
      "classroomId",
      "className",
      "board",
      "type",
      "cycle",
      "date",
      "time",
      "duration",
      "maxMarks",
      "rubricId",
      "gradingMode",
      "status",
      "totalStudents",
      "submitted",
      "metadata"
    ) VALUES (
      ${data.id || null},
      ${data.title || null},
      ${data.classroomId || null},
      ${data.className || null},
      ${data.board || null},
      ${data.type}::"ExamType",
      ${data.cycle}::"ExamCycle",
      ${data.date || null},
      ${data.time || null},
      ${data.duration ?? null},
      ${data.maxMarks ?? null},
      ${data.rubricId || null},
      ${data.gradingMode || null},
      ${data.status}::"StatusCode",
      ${data.totalStudents ?? null},
      ${data.submitted ?? null},
      ${data.metadata ?? null}
    )
    RETURNING
      "id",
      "title",
      "classroomId",
      "className",
      "board",
      "type",
      "cycle",
      "date",
      "time",
      "duration",
      "maxMarks",
      "rubricId",
      "gradingMode",
      "status",
      "totalStudents",
      "submitted",
      "metadata",
      "createdAt",
      "updatedAt";
  `;

  return rows[0] || null;
};

const updateExam = async (id, data) => {
  const assignments = [];

  if (data.title !== undefined) assignments.push(Prisma.sql`"title" = ${data.title}`);
  if (data.classroomId !== undefined) assignments.push(Prisma.sql`"classroomId" = ${data.classroomId}`);
  if (data.className !== undefined) assignments.push(Prisma.sql`"className" = ${data.className}`);
  if (data.board !== undefined) assignments.push(Prisma.sql`"board" = ${data.board}`);
  if (data.type !== undefined) assignments.push(Prisma.sql`"type" = ${data.type}::"ExamType"`);
  if (data.cycle !== undefined) assignments.push(Prisma.sql`"cycle" = ${data.cycle}::"ExamCycle"`);
  if (data.date !== undefined) assignments.push(Prisma.sql`"date" = ${data.date}`);
  if (data.time !== undefined) assignments.push(Prisma.sql`"time" = ${data.time}`);
  if (data.duration !== undefined) assignments.push(Prisma.sql`"duration" = ${data.duration}`);
  if (data.maxMarks !== undefined) assignments.push(Prisma.sql`"maxMarks" = ${data.maxMarks}`);
  if (data.rubricId !== undefined) assignments.push(Prisma.sql`"rubricId" = ${data.rubricId}`);
  if (data.gradingMode !== undefined) assignments.push(Prisma.sql`"gradingMode" = ${data.gradingMode}`);
  if (data.status !== undefined) assignments.push(Prisma.sql`"status" = ${data.status}::"StatusCode"`);
  if (data.totalStudents !== undefined) assignments.push(Prisma.sql`"totalStudents" = ${data.totalStudents}`);
  if (data.submitted !== undefined) assignments.push(Prisma.sql`"submitted" = ${data.submitted}`);
  if (data.metadata !== undefined) assignments.push(Prisma.sql`"metadata" = ${data.metadata}`);

  if (assignments.length === 0) {
    return getExamById(id);
  }

  const rows = await prisma.$queryRaw`
    UPDATE "Exam"
    SET ${Prisma.join(assignments, ", ")}, "updatedAt" = NOW()
    WHERE "id" = ${id}
    RETURNING
      "id",
      "title",
      "classroomId",
      "className",
      "board",
      "type",
      "cycle",
      "date",
      "time",
      "duration",
      "maxMarks",
      "rubricId",
      "gradingMode",
      "status",
      "totalStudents",
      "submitted",
      "metadata",
      "createdAt",
      "updatedAt";
  `;

  return rows[0] || null;
};

const deleteExam = async (id) => {
  await prisma.$executeRaw`
    DELETE FROM "Exam"
    WHERE "id" = ${id};
  `;
};

const listRubrics = () =>
  prisma.rubric.findMany({
    include: { criteria: true },
    orderBy: { createdAt: "asc" },
  });

const getRubricById = (id) =>
  prisma.rubric.findUnique({
    where: { id },
    include: { criteria: true },
  });

const createRubricWithCriteria = (data) =>
  prisma.rubric.create({
    data,
    include: { criteria: true },
  });

const updateRubricWithCriteria = async (id, data) => {
  const { criteria = null, ...rubricData } = data;

  return prisma.$transaction(async (tx) => {
    if (criteria) {
      await tx.rubricCriterion.deleteMany({ where: { rubricId: id } });
    }

    const updated = await tx.rubric.update({
      where: { id },
      data: {
        ...rubricData,
        ...(criteria
          ? {
              criteria: {
                create: criteria,
              },
            }
          : {}),
      },
      include: { criteria: true },
    });

    return updated;
  });
};

const deleteRubric = (id) =>
  prisma.rubric.delete({
    where: { id },
  });

const createNotification = (data) => prisma.notification.create({ data });

const listNotifications = () =>
  prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
  });

const createAttendanceRecord = async (classroomId, payload) => {
  const classroom = await prisma.classroom.findUnique({ where: { id: classroomId } });
  const current = classroom?.recentAttendance || [];
  const updated = [payload, ...current].slice(0, 20);
  return prisma.classroom.update({
    where: { id: classroomId },
    data: { recentAttendance: updated },
  });
};

const addClassroomAnnouncement = async (classroomId, announcement) => {
  const classroom = await prisma.classroom.findUnique({ where: { id: classroomId } });
  const current = classroom?.announcements || [];
  const updated = [announcement, ...current].slice(0, 30);
  return prisma.classroom.update({
    where: { id: classroomId },
    data: { announcements: updated },
  });
};

const listCampuses = () =>
  prisma.campus.findMany({
    orderBy: { name: "asc" },
  });

const getCampusById = (id) => prisma.campus.findUnique({ where: { id } });

const createCampus = (data) => prisma.campus.create({ data });

const listTeacherAllocations = () =>
  prisma.teacherAllocation.findMany({
    orderBy: { createdAt: "asc" },
  });

const createTeacherAllocation = (data) => prisma.teacherAllocation.create({ data });

const listSubscriptionPlans = () =>
  prisma.subscriptionPlan.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

const listSubscriptions = () =>
  prisma.subscription.findMany({
    orderBy: { createdAt: "desc" },
  });

const listBillingTransactions = () =>
  prisma.billingTransaction.findMany({
    orderBy: { createdAt: "desc" },
  });

const listAbsenceAdjustments = () =>
  prisma.absenceAdjustment.findMany({
    orderBy: { createdAt: "desc" },
  });

const createAbsenceAdjustment = (data) => prisma.absenceAdjustment.create({ data });

const listApprovalRequests = () =>
  prisma.approvalRequest.findMany({
    orderBy: { createdAt: "desc" },
  });

const getApprovalRequestById = (id) =>
  prisma.approvalRequest.findUnique({
    where: { id },
  });

const updateApprovalRequest = (id, data) =>
  prisma.approvalRequest.update({
    where: { id },
    data,
  });

const listRevenueData = async () => {
  const snapshot = await prisma.snapshot.findUnique({
    where: { key: "admin_dashboard" },
  });
  return snapshot?.value?.revenueData ?? [];
};

const listPaymentMethodStats = async () => {
  const snapshot = await prisma.snapshot.findUnique({
    where: { key: "admin_dashboard" },
  });
  return snapshot?.value?.paymentMethodStats ?? [];
};

const listTrainingPrograms = () =>
  prisma.trainingProgram.findMany({
    orderBy: { createdAt: "asc" },
  });

const countUsersByRole = (roleCode) =>
  prisma.user.count({
    where: {
      role: {
        code: roleCode,
      },
    },
  });

export {
  addClassroomAnnouncement,
  countUsersByRole,
  createAbsenceAdjustment,
  createAttendanceRecord,
  createCampus,
  createClassroom,
  createExam,
  createExamAnswers,
  createExamAttempt,
  createNotification,
  createPracticalAttempt,
  createRubricWithCriteria,
  createTeacherAllocation,
  deleteClassroom,
  deleteExam,
  deleteRubric,
  getApprovalRequestById,
  getCampusById,
  getClassroomById,
  getExamById,
  getMonthlyQuestions,
  getPracticalProgress,
  getRubricById,
  getStudentAttempts,
  getStudentPracticalAttempts,
  getStudentCertificates,
  listAbsenceAdjustments,
  listApprovalRequests,
  listBillingTransactions,
  listCampuses,
  listClassrooms,
  listExams,
  listNotifications,
  listPaymentMethodStats,
  listRevenueData,
  listRubrics,
  listSubscriptionPlans,
  listSubscriptions,
  listTeacherAllocations,
  listTrainingPrograms,
  updateApprovalRequest,
  updateExam,
  updateRubricWithCriteria,
  updateStudentInstrument,
  updateUserMetadata,
  upsertPracticalProgress,
};
