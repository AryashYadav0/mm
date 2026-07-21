-- Create enums for centralized calendar management
CREATE TYPE "CalendarEventType" AS ENUM (
  'CLASS',
  'CLASS_PERIOD',
  'ATTENDANCE',
  'EXAM',
  'PRACTICAL',
  'MEETING',
  'HOLIDAY',
  'OTHER'
);

CREATE TYPE "CalendarAudience" AS ENUM (
  'ALL',
  'STUDENT',
  'TEACHER',
  'COORDINATOR',
  'PRINCIPAL',
  'CLASSROOM'
);

CREATE TYPE "AttendanceStatus" AS ENUM (
  'PRESENT',
  'ABSENT',
  'LATE',
  'EXCUSED'
);

-- Calendar event table
CREATE TABLE "CalendarEvent" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "eventType" "CalendarEventType" NOT NULL DEFAULT 'OTHER',
  "audience" "CalendarAudience" NOT NULL DEFAULT 'ALL',
  "campusId" TEXT,
  "classroomId" TEXT,
  "classPeriodLabel" TEXT,
  "attendanceRequired" BOOLEAN NOT NULL DEFAULT false,
  "allDay" BOOLEAN NOT NULL DEFAULT false,
  "startAt" TIMESTAMP(3) NOT NULL,
  "endAt" TIMESTAMP(3) NOT NULL,
  "createdById" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "CalendarEvent_pkey" PRIMARY KEY ("id")
);

-- Attendance against calendar events
CREATE TABLE "CalendarAttendance" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "status" "AttendanceStatus" NOT NULL DEFAULT 'PRESENT',
  "note" TEXT,
  "markedById" TEXT,
  "metadata" JSONB,
  "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "CalendarAttendance_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CalendarAttendance_eventId_userId_key"
ON "CalendarAttendance"("eventId", "userId");

CREATE INDEX "CalendarEvent_startAt_idx" ON "CalendarEvent"("startAt");
CREATE INDEX "CalendarEvent_endAt_idx" ON "CalendarEvent"("endAt");
CREATE INDEX "CalendarEvent_eventType_idx" ON "CalendarEvent"("eventType");
CREATE INDEX "CalendarEvent_audience_idx" ON "CalendarEvent"("audience");
CREATE INDEX "CalendarEvent_campusId_idx" ON "CalendarEvent"("campusId");
CREATE INDEX "CalendarEvent_classroomId_idx" ON "CalendarEvent"("classroomId");

CREATE INDEX "CalendarAttendance_eventId_idx" ON "CalendarAttendance"("eventId");
CREATE INDEX "CalendarAttendance_userId_idx" ON "CalendarAttendance"("userId");
CREATE INDEX "CalendarAttendance_status_idx" ON "CalendarAttendance"("status");

ALTER TABLE "CalendarEvent"
ADD CONSTRAINT "CalendarEvent_campusId_fkey"
FOREIGN KEY ("campusId") REFERENCES "Campus"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "CalendarEvent"
ADD CONSTRAINT "CalendarEvent_classroomId_fkey"
FOREIGN KEY ("classroomId") REFERENCES "Classroom"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "CalendarEvent"
ADD CONSTRAINT "CalendarEvent_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "CalendarAttendance"
ADD CONSTRAINT "CalendarAttendance_eventId_fkey"
FOREIGN KEY ("eventId") REFERENCES "CalendarEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CalendarAttendance"
ADD CONSTRAINT "CalendarAttendance_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
