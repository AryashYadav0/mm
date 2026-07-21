import { prisma } from "../src/common/lib/prisma.js";

const run = async () => {
  try {
    const admin = await prisma.user.findFirst({ where: { email: "admin@musicmasters.com" } });
    console.log("\n=== Admin User ===");
    if (!admin) {
      console.log("Admin not found");
    } else {
      console.log({ id: admin.id, email: admin.email, displayName: admin.displayName });
    }

    const campuses = await prisma.campus.findMany({ take: 10, select: { id: true, name: true, city: true } });
    console.log("\n=== Campuses ===");
    console.log(`Found ${campuses.length} campuses`);
    console.log(campuses);

    const plans = await prisma.subscriptionPlan.findMany({ take: 10, select: { id: true, name: true, category: true, monthlyPrice: true } });
    console.log("\n=== Subscription Plans (sample) ===");
    console.log(`Found ${plans.length} plans`);
    console.log(plans);

    const billingTxns = await prisma.billingTransaction.findMany({ take: 5, select: { id: true, entity: true, amount: true, status: true } });
    console.log("\n=== Billing Transactions (sample) ===");
    console.log(billingTxns);

    const absenceAdj = await prisma.absenceAdjustment.findMany({ take: 3, select: { id: true, entity: true, originalFee: true, adjustedFee: true } });
    console.log("\n=== Absence Adjustments (sample) ===");
    console.log(absenceAdj);

    const approvals = await prisma.approvalRequest.findMany({ take: 3, select: { id: true, type: true, field: true, status: true } });
    console.log("\n=== Approval Requests (sample) ===");
    console.log(approvals);

    const allocations = await prisma.teacherAllocation.findMany({ take: 3, select: { id: true, teacherId: true, name: true, campus: true } });
    console.log("\n=== Teacher Allocations (sample) ===");
    console.log(allocations);

  } catch (err) {
    console.error("Check failed:", err);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

run();
