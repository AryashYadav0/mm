/**
 * Frontend: src/lib/apiClient.js
 *
 * Place this file at:  <your-frontend-root>/src/lib/apiClient.js
 *
 * NOTE: The Backend/src/lib/ folder is completely separate — do NOT put
 * this file there. That folder contains prisma.js (the Prisma client).
 *
 * Supports two import styles used across the admin module:
 *
 *   // Named exports (Deshboard, campus, approvals, subscription):
 *   import { fetchDashboard, fetchCampuses, ... } from "../../lib/apiClient";
 *
 *   // Object export (AdminDashboard.jsx):
 *   import { adminApi } from "../../lib/apiClient";
 */

// ─── CONFIG ───────────────────────────────────────────────────────────────────

const BASE_URL = "http://localhost:4000/api/v1/admin";

/**
 * Reads the auth token from common storage keys —
 * no changes needed regardless of which key your login uses.
 */
const getToken = () =>
  localStorage.getItem("authToken") ||
  localStorage.getItem("token") ||
  localStorage.getItem("accessToken") ||
  sessionStorage.getItem("authToken") ||
  sessionStorage.getItem("token") ||
  "";

// ─── CORE FETCH WRAPPER ───────────────────────────────────────────────────────

const apiFetch = async (path, options = {}) => {
  const token = getToken();

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const json = await response.json();

  if (!response.ok) {
    throw new Error(json.error || json.message || `Request failed: HTTP ${response.status}`);
  }

  // sendSuccess() wraps payload as { success: true, data: ... }
  return json.data !== undefined ? json.data : json;
};

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

export const fetchDashboard = () => apiFetch("/dashboard");

// ─── CAMPUS ───────────────────────────────────────────────────────────────────

export const fetchCampuses    = ()            => apiFetch("/campus/all");
export const fetchCampusStats = ()            => apiFetch("/campus/stats");
export const fetchCampusById  = (id)          => apiFetch(`/campus/${id}`);
export const createCampus     = (payload)     => apiFetch("/campus/add",   { method: "POST",   body: JSON.stringify(payload) });
export const updateCampus     = (id, payload) => apiFetch(`/campus/${id}`, { method: "PUT",    body: JSON.stringify(payload) });
export const deleteCampus     = (id)          => apiFetch(`/campus/${id}`, { method: "DELETE" });

// ─── STAFF / TEACHERS ─────────────────────────────────────────────────────────

export const fetchStaff        = ()            => apiFetch("/staff/all");
export const fetchStaffStats   = ()            => apiFetch("/staff/stats");
export const fetchCoordinators = ()            => apiFetch("/teachers/coordinators");
export const createStaff       = (payload)     => apiFetch("/staff/add",   { method: "POST", body: JSON.stringify(payload) });
export const updateStaff       = (id, payload) => apiFetch(`/staff/${id}`, { method: "PUT",  body: JSON.stringify(payload) });

// ─── SUBSCRIPTIONS ────────────────────────────────────────────────────────────

export const fetchSubscriptionPlans  = ()                   => apiFetch("/subscriptions/plans");
export const fetchSubscriptionStatus = (campusId)           => apiFetch(`/subscriptions/status?campusId=${campusId}`);
export const purchaseSubscription    = (planName, campusId) => apiFetch("/subscriptions/purchase", { method: "POST", body: JSON.stringify({ planName, campusId }) });

// ─── APPROVALS ────────────────────────────────────────────────────────────────

export const fetchApprovals       = ()                       => apiFetch("/approvals");
export const updateApprovalStatus = (id, status, reason = "") => apiFetch(`/approvals/${id}`, { method: "PUT", body: JSON.stringify({ status, reason }) });

// ─── adminApi OBJECT ──────────────────────────────────────────────────────────
// AdminDashboard.jsx uses:  import { adminApi } from "../../lib/apiClient"
// This maps all adminApi.xxx() calls to the named exports above.

export const adminApi = {
  getDashboard:          fetchDashboard,
  getCampuses:           fetchCampuses,
  getCampusStats:        fetchCampusStats,
  getCampusById:         fetchCampusById,
  createCampus:          createCampus,
  updateCampus:          updateCampus,
  deleteCampus:          deleteCampus,

  getTeacherAllocations: fetchStaff,
  getStaffStats:         fetchStaffStats,
  getCoordinators:       fetchCoordinators,
  createStaff:           createStaff,
  updateStaff:           updateStaff,

  getSubscriptions:      fetchSubscriptionPlans,
  getSubscriptionStatus: fetchSubscriptionStatus,
  purchaseSubscription:  purchaseSubscription,

  getApprovals:          fetchApprovals,
  approveRequest:        (id)         => updateApprovalStatus(id, "Approved"),
  rejectRequest:         (id, reason) => updateApprovalStatus(id, "Rejected", reason),
};