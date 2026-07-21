import { Router } from "express";
import {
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
} from "../controllers/adminController.js";
import { validateBody, validateParams } from "../../../common/middleware/validate.js";
import { asyncHandler } from "../../../common/utils/asyncHandler.js";
import {
  approvalIdParamSchema,
  campusIdParamSchema,
  createCampusSchema,
  createTeacherAllocationSchema,
} from "../validators/adminSchemas.js";

const adminRouter = Router();

// --- DASHBOARD ---
adminRouter.get("/dashboard", asyncHandler(adminDashboardController));

// --- CAMPUS ---
adminRouter.get("/campus/all", asyncHandler(adminCampusesController));
adminRouter.get("/campus/stats", asyncHandler(adminCampusStatsController));
adminRouter.post("/campus/add", validateBody(createCampusSchema), asyncHandler(adminCreateCampusController));
adminRouter.get("/campus/:id", validateParams(campusIdParamSchema), asyncHandler(adminCampusDetailsController));
adminRouter.put("/campus/:id", asyncHandler(adminUpdateCampusController));
adminRouter.delete("/campus/:id", asyncHandler(adminDeleteCampusController));

// --- STAFF ---
adminRouter.get("/staff/all", asyncHandler(adminTeacherAllocationsController));
adminRouter.get("/staff/stats", asyncHandler(adminStaffStatsController));
adminRouter.post("/staff/add", validateBody(createTeacherAllocationSchema), asyncHandler(adminCreateTeacherAllocationController));
adminRouter.put("/staff/:id", asyncHandler(adminUpdateStaffController));
adminRouter.get("/teachers/coordinators", asyncHandler(adminTeacherAllocationsController));

// --- SUBSCRIPTIONS ---
adminRouter.get("/subscriptions/plans", asyncHandler(adminSubscriptionsController));
adminRouter.get("/subscriptions/status", asyncHandler(adminSubscriptionStatusController));
adminRouter.post("/subscriptions/purchase", asyncHandler(adminPurchaseSubscriptionController));

// --- BILLING ---
adminRouter.get("/billing/summary", asyncHandler(adminBillingController));

// --- APPROVALS ---
adminRouter.get("/approvals", asyncHandler(adminApprovalsController));
adminRouter.put(
  "/approvals/:id",
  validateParams(approvalIdParamSchema),
  asyncHandler(async (req, res, next) => {
    const { status } = req.body;
    if (status === "Approved") {
      return adminApproveController(req, res, next);
    } else if (status === "Rejected") {
      req.body.reason = req.body.reason || "Rejected by Admin";
      return adminRejectController(req, res, next);
    } else {
      return res.status(400).json({ error: "Invalid status." });
    }
  })
);

export { adminRouter };
