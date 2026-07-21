import { prisma } from "../../../common/lib/prisma.js";
import { getSnapshot } from "../../../common/repositories/snapshotRepository.js";
import {
  computeHalfAdjustment,
  isEligibleAbsenceCategory,
  isValidHalfAdjustment,
  nextApprovalStatus,
} from "../../../common/utils/billingRules.js";
import { ApiError } from "../../../common/utils/errors.js";

const statusToLabel = (status) => {
  if (status === "ACTIVE") return "Active";
  if (status === "INACTIVE") return "Inactive";
  if (status === "SETUP") return "Setup";
  if (status === "PENDING") return "Pending";
  if (status === "APPROVED") return "Approved";
  if (status === "REJECTED") return "Rejected";
  return status;
};

const normalizeCategory = (value) => {
  const text = String(value || "").toLowerCase();
  if (text.includes("individual")) return "Individual";
  if (text.includes("coaching")) return "Coaching";
  if (text.includes("school")) return "School";
  return "";
};

const parseAmount = (text) => {
  const match = String(text || "").replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
};

const mapCampus = (campus) => ({
  id: campus.id,
  name: campus.name,
  city: campus.city, 
  location: campus.city, 
  principal: campus.principal,
  coordinators: campus.coordinators || {},
  curriculum: campus.curriculum || [],
  teachers: campus.teachers,
  students: campus.students,
  status: statusToLabel(campus.status),
  classesCreated: campus.classesCreated,
  address: campus.metadata?.address || "", 
  established: campus.metadata?.established || "",
  principalEmail: campus.metadata?.principalEmail || "",
  principalPhone: campus.metadata?.principalPhone || "",
  current_plan: campus.metadata?.current_plan || "Silver", 
});

const mapApproval = (item) => {
  return {
    id: item.id,
    employee_name: item.fromLabel, 
    employee_id: item.metadata?.employeeId || "N/A",
    request_type: item.type || item.field, 
    current_value: item.field || "N/A", 
    requested_value: item.value || "N/A", 
    reason: item.metadata?.reason || "No reason provided",
    current_role: item.metadata?.role || "Teacher", 
    campus: item.metadata?.campus || "Main Campus",
    status: statusToLabel(item.status),
    reviewedBy: item.reviewedBy,
    reviewedAt: item.reviewedAt,
  };
};

const buildStudentTrendData = async () => {
  const students = await prisma.user.findMany({
    where: { role: { code: "STUDENT" } },
    select: { createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const monthEnd = new Date(
      monthDate.getFullYear(),
      monthDate.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );

    return {
      month: monthDate.toLocaleString("en-US", { month: "short" }),
      count: students.filter((student) => student.createdAt <= monthEnd).length,
    };
  });
};

// --- DASHBOARD DATA ---
const getDashboardData = async () => {
  const snapshot = (await getSnapshot("admin_dashboard")) || {};
  
  const [studentCount, teacherCount, campusCount, pendingApprovals, studentTrendData] = await Promise.all([
    prisma.user.count({ where: { role: { code: 'STUDENT' } } }),
    prisma.user.count({ where: { role: { code: 'TEACHER' } } }),
    prisma.campus.count(),
    prisma.approvalRequest.count({ where: { status: 'PENDING' } }),
    buildStudentTrendData(),
  ]);

  const requests = await prisma.approvalRequest.findMany({ 
    where: { status: 'PENDING' },
    take: 5 
  });

  const campuses = await prisma.campus.findMany({ take: 5 });

  return {
    activeCampuses: campusCount,
    totalStudents: studentCount,
    activeTeachers: teacherCount,
    studentTrend: studentTrendData,
    profileRequests: requests.map(mapApproval),
    campuses: campuses.map(mapCampus),
    summary: snapshot.summary || {}
  };
};

// --- CAMPUS LOGIC ---
const getCampuses = async () => {
  const rows = await prisma.campus.findMany({
    orderBy: { createdAt: 'desc' }
  });
  return rows.map(mapCampus);
};

const getCampusDetails = async (id) => {
  const campus = await prisma.campus.findUnique({ where: { id } });
  if (!campus) throw new ApiError(404, "Campus not found.");
  return mapCampus(campus);
};

const createCampusRecord = async (payload) => {
  const id = payload.id || `CMP-${Date.now().toString().slice(-6)}`;
  
  const metadata = {
    address: payload.address,
    established: payload.established,
    principalEmail: payload.principalEmail,
    principalPhone: payload.principalPhone,
    current_plan: "Silver" 
  };

  const row = await prisma.campus.create({
    data: {
      id,
      name: payload.name,
      city: payload.location || payload.city, 
      principal: payload.principalName || payload.principal || "Pending Assignment",
      coordinators: payload.coordinators || {},
      curriculum: Array.isArray(payload.curriculum) ? payload.curriculum : (payload.curriculum ? payload.curriculum.split(',').map(s=>s.trim()) : []),
      teachers: payload.teachers ?? 0,
      students: payload.students ?? 0,
      status: payload.status || "SETUP",
      classesCreated: payload.classesCreated ?? 0,
      metadata
    }
  });

  return mapCampus(row);
};

const updateCampusRecord = async (id, payload) => {
  const existing = await prisma.campus.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Campus not found.");

  const metadata = {
    ...(existing.metadata || {}),
    address: payload.address,
    established: payload.established,
    principalEmail: payload.principalEmail,
    principalPhone: payload.principalPhone,
  };

  const updated = await prisma.campus.update({
    where: { id },
    data: {
      name: payload.name,
      city: payload.location,
      principal: payload.principalName,
      students: payload.students,
      status: payload.status,
      curriculum: Array.isArray(payload.curriculum) ? payload.curriculum : payload.curriculum.split(',').map(s=>s.trim()),
      metadata
    }
  });

  return mapCampus(updated);
};

const deleteCampusRecord = async (id) => {
  await prisma.campus.delete({ where: { id } });
  return { message: "Campus deleted successfully" };
};

const getCampusStats = async () => {
  const [total, active, setup, students] = await Promise.all([
    prisma.campus.count(),
    prisma.campus.count({ where: { status: 'ACTIVE' } }),
    prisma.campus.count({ where: { status: 'SETUP' } }),
    prisma.campus.aggregate({ _sum: { students: true } })
  ]);
  return {
    total_campuses: total,
    active_campuses: active,
    setup_campuses: setup,
    total_students: students._sum.students || 0
  };
};

// --- TEACHER/STAFF LOGIC FIXED FOR DB SCHEMA ---
const getTeacherAllocations = async () => {
  const users = await prisma.user.findMany({
    where: {
      role: {
        code: { in: ['TEACHER', 'ADMIN'] }
      }
    },
    include: { role: true },
    orderBy: { createdAt: 'desc' }
  });

  return users.map(user => {
    const staffRole = user.metadata?.staffRole || (user.role?.code === 'ADMIN' ? 'Principal' : 'Teacher');

    return {
      id: user.id,
      name: user.displayName || "Unknown",
      email: user.email || "",
      phone: user.metadata?.phone || "",
      role: staffRole,
      campus_id: user.campusId || "", 
      instrument: user.metadata?.instrument || "",
      level: user.metadata?.level || "",
      specialization: user.metadata?.specialization || "",
      assigned_classes: user.metadata?.classes ? user.metadata.classes.join(', ') : "", 
      classes: user.metadata?.classes || [], 
      status: user.metadata?.status || "Active", 
      join_date: user.metadata?.join_date || user.createdAt,
      metadata: user.metadata
    };
  });
};

const createTeacherAllocationRecord = async (payload) => {
  try {
    const frontendRole = payload.role || "Teacher";
    const dbRoleCode = frontendRole.toUpperCase() === "PRINCIPAL" ? "ADMIN" : "TEACHER";

    const metadata = {
      staffRole: frontendRole, 
      status: payload.status || "Active", 
      phone: payload.phone,
      join_date: payload.join_date,
      instrument: payload.instrument || "",
      level: payload.level || "",
      specialization: payload.specialization || "",
      classes: payload.classes || [] 
    };

    const campusIdToConnect = payload.campus || payload.campus_id;

    const dataToSave = {
      email: payload.email,
      displayName: payload.name, 
      passwordHash: "temp_password_hash_change_later", 
      ...(campusIdToConnect && { campus: { connect: { id: campusIdToConnect } } }), 
      role: {
        connect: { code: dbRoleCode }
      },
      metadata
    };

    if (payload.id && String(payload.id).trim() !== "") {
        dataToSave.id = String(payload.id).trim();
    }

    return await prisma.user.create({
      data: dataToSave
    });
  } catch (error) {
    if (error.code === 'P2002') {
      if (error.meta?.target?.includes('email')) {
        throw new ApiError(400, "This email is already registered. Please use a different email address.");
      }
      if (error.meta?.target?.includes('id')) {
        throw new ApiError(400, "This Employee ID is already in use. Please clear the ID field to auto-generate a new one.");
      }
    }
    throw error;
  }
};

const updateStaffRecord = async (id, payload) => {
  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new ApiError(404, "User not found.");

    const frontendRole = payload.role || user.metadata?.staffRole || "Teacher";
    const dbRoleCode = frontendRole.toUpperCase() === "PRINCIPAL" ? "ADMIN" : "TEACHER";

    const metadata = {
      ...(typeof user.metadata === 'object' ? user.metadata : {}),
      staffRole: frontendRole,
      status: payload.status,
      phone: payload.phone,
      join_date: payload.join_date,
      instrument: payload.instrument,
      level: payload.level,
      specialization: payload.specialization,
      classes: payload.classes
    };

    const campusIdToConnect = payload.campus || payload.campus_id;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        displayName: payload.name,
        email: payload.email,
        ...(campusIdToConnect && { campus: { connect: { id: campusIdToConnect } } }),
        role: { connect: { code: dbRoleCode } },
        metadata
      },
      include: { role: true }
    });

    return { 
      ...updated, 
      name: updated.displayName,
      email: updated.email, 
      phone: metadata.phone, 
      campus_id: updated.campusId, 
      assigned_classes: metadata.classes ? metadata.classes.join(', ') : "",
      classes: metadata.classes 
    };
  } catch (error) {
    if (error.code === 'P2002') {
      if (error.meta?.target?.includes('email')) {
        throw new ApiError(400, "This email is already registered to another user.");
      }
      if (error.meta?.target?.includes('id')) {
        throw new ApiError(400, "This Employee ID is already in use.");
      }
    }
    throw error;
  }
};

const getStaffStats = async () => {
  try {
    const users = await prisma.user.findMany({
      where: { role: { code: { in: ['TEACHER', 'ADMIN'] } } },
      select: { metadata: true, role: true }
    });

    let total_teachers = 0, total_coordinators = 0, total_principals = 0, on_leave = 0;

    users.forEach(u => {
      const role = u.metadata?.staffRole || u.role?.code;
      const status = u.metadata?.status || "Active";

      if (role === 'Teacher' || role === 'TEACHER') total_teachers++;
      else if (role === 'Coordinator' || role === 'COORDINATOR') total_coordinators++;
      else if (role === 'Principal' || role === 'ADMIN') total_principals++;

      if (status === 'On Leave' || status === 'Inactive' || status === 'INACTIVE') on_leave++;
    });

    return { total_teachers, total_coordinators, total_principals, on_leave };
  } catch (error) {
    console.error("Error in getStaffStats:", error);
    return { total_teachers: 0, total_coordinators: 0, total_principals: 0, on_leave: 0 };
  }
};

// --- SUBSCRIPTIONS ---
const getSubscriptionsData = async () => {
  const [plans, subscriptions] = await Promise.all([
    prisma.subscriptionPlan.findMany(),
    prisma.subscription.findMany()
  ]);
  return { plans, subscriptions };
};

const getSubscriptionStatus = async (campusId) => {
  const sub = await prisma.subscription.findFirst({
    where: { campusId },
    orderBy: { createdAt: 'desc' }
  });
  return { currentPlan: sub?.planName || 'Silver' };
};

const purchaseSubscription = async (planName, campusId) => {
  await prisma.campus.update({
    where: { id: campusId },
    data: { metadata: { current_plan: planName } }
  });
  
  await prisma.subscription.create({
    data: {
      entity: "Campus",
      category: "School",
      planName: planName,
      status: "Active",
      campusId
    }
  });

  return { message: "Subscription updated successfully" };
};

// --- BILLING & APPROVALS ---
const getBillingData = async () => {
  const [transactions, absenceAdjustments, snapshot] = await Promise.all([
    prisma.billingTransaction.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.absenceAdjustment.findMany({ orderBy: { createdAt: 'desc' } }),
    getSnapshot("admin_dashboard"),
  ]);
  const billingSnapshot = snapshot || {};

  return {
    transactions,
    absenceAdjustments: absenceAdjustments.map((item) => ({
      ...item,
      status: statusToLabel(item.status),
    })),
    revenueData: Array.isArray(billingSnapshot.revenueData)
      ? billingSnapshot.revenueData
      : [], 
    paymentMethodStats: Array.isArray(billingSnapshot.paymentMethodStats)
      ? billingSnapshot.paymentMethodStats
      : []
  };
};

const getApprovals = async () => {
  const approvals = await prisma.approvalRequest.findMany({
    orderBy: { createdAt: 'desc' }
  });
  return approvals.map(mapApproval);
};

const applyAbsenceAdjustmentOnApproval = async (approval, reviewerName) => {
  if (!isEligibleAbsenceCategory(approval.metadata?.category)) {
    throw new ApiError(400, "50% absence adjustment allowed only for Individual or Coaching.");
  }
  await prisma.absenceAdjustment.create({
    data: {
      id: `ABS-${Date.now().toString().slice(-6)}`,
      entity: approval.fromLabel,
      category: approval.metadata?.category || "General",
      student: approval.metadata?.student || "Unknown",
      originalFee: Number(approval.metadata?.originalFee || 0),
      adjustedFee: Number(approval.metadata?.adjustedFee || 0),
      reason: approval.field,
      approvedBy: reviewerName,
      date: new Date().toLocaleDateString(),
      status: "APPROVED",
    }
  });
};

// ✅ FIX: Added reviewer = {} fallback to prevent crash when auth is disabled
const approveRequest = async (id, reviewer = {}) => {
  const approval = await prisma.approvalRequest.findUnique({ where: { id } });
  if (!approval) throw new ApiError(404, "Approval request not found.");
  
  // Safely extract reviewer name
  const reviewerName = reviewer?.displayName || reviewer?.name || reviewer?.email || "System Admin";
  const reviewerId = reviewer?.id || "SYSTEM";

  if (String(approval.type).toLowerCase().includes("absence")) {
    await applyAbsenceAdjustmentOnApproval(approval, reviewerName);
  }

  const updated = await prisma.approvalRequest.update({
    where: { id },
    data: {
      status: "APPROVED",
      reviewedBy: reviewerName,
      reviewedAt: new Date(),
      metadata: { ...(typeof approval.metadata === 'object' ? approval.metadata : {}), reviewedById: reviewerId, decision: "approved" },
    }
  });

  return mapApproval(updated);
};

// ✅ FIX: Added reviewer = {} fallback to prevent crash when auth is disabled
const rejectRequest = async (id, reviewer = {}, reason) => {
  const approval = await prisma.approvalRequest.findUnique({ where: { id } });
  if (!approval) throw new ApiError(404, "Approval request not found.");

  // Safely extract reviewer name
  const reviewerName = reviewer?.displayName || reviewer?.name || reviewer?.email || "System Admin";
  const reviewerId = reviewer?.id || "SYSTEM";

  const updated = await prisma.approvalRequest.update({
    where: { id },
    data: {
      status: "REJECTED",
      reviewedBy: reviewerName,
      reviewedAt: new Date(),
      metadata: { ...(typeof approval.metadata === 'object' ? approval.metadata : {}), reviewedById: reviewerId, decision: "rejected", reason: reason || "Rejected by Admin" },
    }
  });

  return mapApproval(updated);
};

export {
  approveRequest,
  createCampusRecord,
  createTeacherAllocationRecord,
  getApprovals,
  getBillingData,
  getCampusDetails,
  getCampuses,
  getDashboardData,
  getSubscriptionsData,
  getTeacherAllocations,
  rejectRequest,
  updateCampusRecord,
  deleteCampusRecord,
  getCampusStats,
  getStaffStats,
  updateStaffRecord,
  getSubscriptionStatus,
  purchaseSubscription
};
