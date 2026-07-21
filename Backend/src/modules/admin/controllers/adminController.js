import {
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
} from "../services/adminService.js";
import { sendSuccess } from "../../../common/utils/http.js";

const adminDashboardController = async (_, res) => {
  const data = await getDashboardData();
  sendSuccess(res, data);
};

// Campus Controllers
const adminCampusesController = async (_, res) => {
  const data = await getCampuses();
  sendSuccess(res, data);
};

const adminCampusStatsController = async (_, res) => {
  const data = await getCampusStats();
  sendSuccess(res, data);
};

const adminCampusDetailsController = async (req, res) => {
  const data = await getCampusDetails(req.validatedParams.id);
  sendSuccess(res, data);
};

const adminCreateCampusController = async (req, res) => {
  const data = await createCampusRecord(req.validatedBody);
  sendSuccess(res, data, 201);
};

const adminUpdateCampusController = async (req, res) => {
  const data = await updateCampusRecord(req.params.id, req.body); // Using req.body directly for flexibility
  sendSuccess(res, data);
};

const adminDeleteCampusController = async (req, res) => {
  const data = await deleteCampusRecord(req.params.id);
  sendSuccess(res, data);
};

// Staff Controllers
const adminTeacherAllocationsController = async (_, res) => {
  const data = await getTeacherAllocations();
  sendSuccess(res, data);
};

const adminStaffStatsController = async (_, res) => {
  const data = await getStaffStats();
  sendSuccess(res, data);
};

const adminCreateTeacherAllocationController = async (req, res) => {
  const data = await createTeacherAllocationRecord(req.validatedBody);
  sendSuccess(res, data, 201);
};

const adminUpdateStaffController = async (req, res) => {
  const data = await updateStaffRecord(req.params.id, req.body);
  sendSuccess(res, data);
};

// Subscription Controllers
const adminSubscriptionsController = async (_, res) => {
  const data = await getSubscriptionsData();
  sendSuccess(res, data);
};

const adminSubscriptionStatusController = async (req, res) => {
  const { campusId } = req.query;
  const data = await getSubscriptionStatus(campusId);
  sendSuccess(res, data);
};

const adminPurchaseSubscriptionController = async (req, res) => {
  const { planName, campusId } = req.body;
  const data = await purchaseSubscription(planName, campusId);
  sendSuccess(res, data, 201);
};

// Billing & Approvals
const adminBillingController = async (_, res) => {
  const data = await getBillingData();
  sendSuccess(res, data);
};

const adminApprovalsController = async (_, res) => {
  const data = await getApprovals();
  sendSuccess(res, data);
};

const adminApproveController = async (req, res) => {
  const data = await approveRequest(req.validatedParams.id, req.user);
  sendSuccess(res, data);
};

const adminRejectController = async (req, res) => {
  const data = await rejectRequest(
    req.validatedParams.id,
    req.user,
    req.validatedBody.reason,
  );
  sendSuccess(res, data);
};

export {
  adminApproveController,
  adminApprovalsController,
  adminBillingController,
  adminCampusDetailsController,
  adminCampusStatsController,
  adminCampusesController,
  adminCreateCampusController,
  adminUpdateCampusController,
  adminDeleteCampusController,
  adminCreateTeacherAllocationController,
  adminDashboardController,
  adminRejectController,
  adminStaffStatsController,
  adminSubscriptionsController,
  adminSubscriptionStatusController,
  adminPurchaseSubscriptionController,
  adminTeacherAllocationsController,
  adminUpdateStaffController
};
