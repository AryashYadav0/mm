import { prisma } from "../src/common/lib/prisma.js";

const email = "priya.sharma@musicmasters.edu";

const run = async () => {
  try {
    const teacher = await prisma.user.findUnique({ where: { email } });
    console.log("\n=== Teacher ===");
    if (!teacher) {
      console.log(`Teacher not found: ${email}`);
    } else {
      console.log({ id: teacher.id, email: teacher.email, displayName: teacher.displayName, externalId: teacher.externalId, roleId: teacher.roleId });
    }

    const classrooms = await prisma.classroom.findMany({ where: { id: { in: ["CL-001", "CL-002", "CL-003"] } }, select: { id: true, name: true, board: true, enrolled: true } });
    console.log("\n=== Classrooms (CL-001..CL-003) ===");
    console.log(`Found ${classrooms.length} classrooms`);
    console.log(classrooms);

    const rubrics = await prisma.rubric.findMany({ where: { id: { in: ["RB-001", "RB-002", "RB-003"] } }, select: { id: true, name: true, type: true } });
    console.log("\n=== Rubrics RB-001..RB-003 ===");
    console.log(rubrics);

    const exams = await prisma.exam.findMany({ where: { id: { in: ["EX-001", "EX-002", "EX-003", "EX-004"] } }, select: { id: true, title: true, cycle: true, status: true } });
    console.log("\n=== Exams EX-001..EX-004 ===");
    console.log(exams);

    const notifications = await prisma.notification.findMany({ take: 6, orderBy: { id: 'asc' }, select: { id: true, message: true, sentOn: true, channel: true } });
    console.log("\n=== Notifications (sample) ===");
    console.log(notifications);

  } catch (err) {
    console.error("Check failed:", err);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

run();
