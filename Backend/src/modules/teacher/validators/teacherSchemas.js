import { z } from "zod";

const classroomIdParamSchema = z.object({
  id: z.string().min(1),
});

const examIdParamSchema = z.object({
  id: z.string().min(1),
});

const rubricIdParamSchema = z.object({
  id: z.string().min(1),
});

const createClassroomSchema = z.object({
  id: z.string().optional(),
  campusId: z.string().optional(),
  name: z.string().min(1),
  board: z.string().min(1),
  instrument: z.string().min(1),
  grade: z.string().min(1),
  section: z.string().min(1),
  mode: z.enum(["Online", "Offline", "Hybrid"]),
  capacity: z.coerce.number().int().positive(),
  enrolled: z.coerce.number().int().min(0).optional(),
  schedule: z.string().min(1),
  status: z.enum(["ACTIVE", "INACTIVE", "SETUP"]).optional(),
  materials: z.coerce.number().int().min(0).optional(),
  avgAttendance: z.coerce.number().int().min(0).max(100).optional(),
  nextClass: z.string().optional(),
});

const attendanceSchema = z
  .object({
    date: z.string().optional(),
    present: z.coerce.number().int().min(0),
    absent: z.coerce.number().int().min(0),
    total: z.coerce.number().int().positive(),
    takenBy: z.string().optional(),
  })
  .refine((payload) => payload.present + payload.absent === payload.total, {
    message: "present + absent must equal total.",
    path: ["total"],
  });

const announcementSchema = z.object({
  message: z.string().min(1),
  type: z.string().optional(),
  date: z.string().optional(),
});

const createExamSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1),
  classId: z.string().optional(),
  className: z.string().optional(),
  board: z.string().optional(),
  type: z.enum(["Theory", "Practical", "THEORY", "PRACTICAL"]),
  cycle: z.enum(["Monthly", "Quarterly", "Half-Yearly", "Yearly", "monthly", "quarterly", "half-yearly", "halfYearly", "yearly"]),
  date: z.string().optional(),
  time: z.string().optional(),
  duration: z.coerce.number().int().positive().optional(),
  maxMarks: z.coerce.number().int().positive().optional(),
  rubricId: z.string().optional(),
  gradingMode: z.string().optional(),
  status: z.enum(["ACTIVE", "COMPLETED", "IN_PROGRESS"]).optional(),
  totalStudents: z.coerce.number().int().min(0).optional(),
  submitted: z.coerce.number().int().min(0).optional(),
});

const updateExamSchema = createExamSchema.partial();

const rubricCriterionSchema = z.object({
  name: z.string().min(1),
  weightage: z.coerce.number().int().min(0),
  description: z.string().min(1),
});

const createRubricSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  type: z.enum(["Theory", "Practical", "THEORY", "PRACTICAL"]),
  criteria: z.array(rubricCriterionSchema).min(1),
  createdOn: z.string().optional(),
  lastUsed: z.string().optional(),
  usageCount: z.coerce.number().int().min(0).optional(),
});

const updateRubricSchema = createRubricSchema.partial();

const sendNotificationSchema = z.object({
  target: z.string().optional(),
  targetUserId: z.string().optional(),
  message: z.string().min(1),
  type: z.string().optional(),
  channel: z.string().optional(),
  subject: z.string().optional(),
  toEmail: z.string().email().optional(),
  toPhone: z.string().optional(),
  sentOn: z.string().optional(),
});

const profilePhotoSchema = z.object({
  profilePhoto: z
    .string()
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, "Profile photo must be a JPEG data URL.")
    .max(3 * 1024 * 1024, "Profile photo is too large."),
});

const reportExportQuerySchema = z.object({
  type: z.string().optional(),
});

export {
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
};
