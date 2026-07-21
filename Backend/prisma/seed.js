import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const countModels = async () => ({
  roles: await prisma.role.count(),
  users: await prisma.user.count(),
  campuses: await prisma.campus.count(),
  classrooms: await prisma.classroom.count(),
  exams: await prisma.exam.count(),
  questions: await prisma.question.count(),
  subscriptionPlans: await prisma.subscriptionPlan.count(),
  snapshots: await prisma.snapshot.count(),
});

const seed = async () => {
  const counts = await countModels();

  console.log("Static seed data has been removed.");
  console.log("The application now reads its content from the configured database.");
  console.log("Database connection verified with current counts:");
  console.log(JSON.stringify(counts, null, 2));
};

seed()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
