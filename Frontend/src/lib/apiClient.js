const API_BASE_URL =
	import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api/v1";

const ACCESS_TOKEN_KEY = "mm_access_token";
const USER_KEY = "mm_user";

let refreshPromise = null;

const readStorage = (key) => {
	try {
		return window.localStorage.getItem(key);
	} catch {
		return null;
	}
};

const writeStorage = (key, value) => {
	try {
		if (value === null || value === undefined) {
			window.localStorage.removeItem(key);
			return;
		}
		window.localStorage.setItem(key, value);
	} catch {
		// Ignore storage failures.
	}
};

const getAccessToken = () => readStorage(ACCESS_TOKEN_KEY);

const getStoredUser = () => {
	const raw = readStorage(USER_KEY);
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
			return null;
		}
		return parsed;
	} catch {
		return null;
	}
};

const setAuthSession = ({ accessToken, user }) => {
	if (accessToken) writeStorage(ACCESS_TOKEN_KEY, accessToken);
	writeStorage("mm_refresh_token", null);
	if (user) writeStorage(USER_KEY, JSON.stringify(user));
};

const clearAuthSession = () => {
	writeStorage(ACCESS_TOKEN_KEY, null);
	writeStorage("mm_refresh_token", null);
	writeStorage(USER_KEY, null);
};

const parseJsonSafe = async (response) => {
	try {
		return await response.json();
	} catch {
		return null;
	}
};

const refreshAccessToken = async () => {
	if (refreshPromise) return refreshPromise;

	refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({}),
		credentials: "include",
	})
		.then(async (response) => {
			const payload = await parseJsonSafe(response);
			if (!response.ok || !payload?.success) {
				throw new Error(payload?.error?.message || "Session refresh failed.");
			}
			setAuthSession(payload.data);
			return payload.data.accessToken;
		})
		.finally(() => {
			refreshPromise = null;
		});

	return refreshPromise;
};

const request = async (
	path,
	{ method = "GET", body, withAuth = true } = {},
) => {
	const headers = { "Content-Type": "application/json" };
	const accessToken = getAccessToken();
	if (withAuth && accessToken) {
		headers.Authorization = `Bearer ${accessToken}`;
	}

	const response = await fetch(`${API_BASE_URL}${path}`, {
		method,
		headers,
		body: body ? JSON.stringify(body) : undefined,
		credentials: "include",
	});

	if (response.status === 401 && withAuth) {
		try {
			const nextAccessToken = await refreshAccessToken();
			const retryHeaders = {
				...headers,
				Authorization: `Bearer ${nextAccessToken}`,
			};
			const retryResponse = await fetch(`${API_BASE_URL}${path}`, {
				method,
				headers: retryHeaders,
				body: body ? JSON.stringify(body) : undefined,
				credentials: "include",
			});
			const retryPayload = await parseJsonSafe(retryResponse);
			if (!retryResponse.ok || !retryPayload?.success) {
				throw new Error(retryPayload?.error?.message || "Request failed.");
			}
			return retryPayload.data;
		} catch (error) {
			clearAuthSession();
			throw error;
		}
	}

	const payload = await parseJsonSafe(response);
	if (!response.ok || !payload?.success) {
		throw new Error(payload?.error?.message || "Request failed.");
	}

	return payload.data;
};

const authApi = {
	login: async ({ email, password }) => {
		const data = await request("/auth/login", {
			method: "POST",
			withAuth: false,
			body: { email, password },
		});
		setAuthSession(data);
		return data;
	},
	me: async () => request("/auth/me"),
	logout: async () => {
		try {
			await request("/auth/logout", {
				method: "POST",
				withAuth: Boolean(getAccessToken()),
				body: {},
			});
		} finally {
			clearAuthSession();
		}
	},
};

const studentApi = {
	getDashboard: () => request("/student/dashboard"),
	getProfile: () => request("/student/profile"),
	updateInstrument: (instrument) =>
		request("/student/profile/instrument", {
			method: "PATCH",
			body: { instrument },
		}),
	getWrittenExam: (cycle) => request(`/student/exams/written/${cycle}`),
	submitWrittenExam: (cycle, answers) =>
		request(`/student/exams/written/${cycle}/submit`, {
			method: "POST",
			body: { answers },
		}),
	getPracticalContent: () => request("/student/exams/practical/content"),
	submitPracticalStage: (stage, payload) =>
		request(`/student/exams/practical/${stage}/submit`, {
			method: "POST",
			body: { payload },
		}),
	getAttempts: () => request("/student/attempts"),
	getCertificates: () => request("/student/certificates"),
};

const teacherApi = {
	getDashboard: () => request("/teacher/dashboard"),
	getProfile: () => request("/teacher/profile"),
	updateProfilePhoto: (profilePhoto) =>
		request("/teacher/profile/photo", {
			method: "PATCH",
			body: { profilePhoto },
		}),
	getClassrooms: () => request("/teacher/classrooms"),
	createClassroom: (payload) =>
		request("/teacher/classrooms", { method: "POST", body: payload }),
	getClassroom: (id) => request(`/teacher/classrooms/${id}`),
	deleteClassroom: (id) =>
		request(`/teacher/classrooms/${id}`, { method: "DELETE" }),
	postAttendance: (id, payload) =>
		request(`/teacher/classrooms/${id}/attendance`, {
			method: "POST",
			body: payload,
		}),
	postAnnouncement: (id, payload) =>
		request(`/teacher/classrooms/${id}/announcements`, {
			method: "POST",
			body: payload,
		}),
	getExams: () => request("/teacher/exams"),
	createExam: (payload) =>
		request("/teacher/exams", { method: "POST", body: payload }),
	updateExam: (id, payload) =>
		request(`/teacher/exams/${id}`, { method: "PATCH", body: payload }),
	deleteExam: (id) => request(`/teacher/exams/${id}`, { method: "DELETE" }),
	getRubrics: () => request("/teacher/rubrics"),
	createRubric: (payload) =>
		request("/teacher/rubrics", { method: "POST", body: payload }),
	updateRubric: (id, payload) =>
		request(`/teacher/rubrics/${id}`, { method: "PATCH", body: payload }),
	deleteRubric: (id) => request(`/teacher/rubrics/${id}`, { method: "DELETE" }),
	sendNotification: (payload) =>
		request("/teacher/notifications/send", { method: "POST", body: payload }),
	getReports: () => request("/teacher/reports/summary"),
};

const adminApi = {
	getDashboard: () => request("/admin/dashboard"),
	getCampuses: () => request("/admin/campuses"),
	createCampus: (payload) =>
		request("/admin/campuses", { method: "POST", body: payload }),
	getCampus: (id) => request(`/admin/campuses/${id}`),
	getTeacherAllocations: async () => {
		const rows = await request("/admin/teachers/allocations");
		return rows.map((item) => ({
			...item,
			status:
				item.status === "ACTIVE"
					? "Active"
					: item.status === "INACTIVE"
						? "Inactive"
						: item.status === "COMPLETED"
							? "Completed"
							: item.status,
		}));
	},
	createTeacherAllocation: (payload) =>
		request("/admin/teachers/allocations", { method: "POST", body: payload }),
	getSubscriptions: async () => {
		const payload = await request("/admin/subscriptions/plans");
		const plans = payload?.plans || [];
		const grouped = plans.reduce((acc, plan) => {
			if (!acc[plan.category]) {
				acc[plan.category] = { category: plan.category, tiers: [] };
			}
			acc[plan.category].tiers.push({
				name: plan.name,
				monthlyPrice: plan.monthlyPrice,
				yearlyPrice: plan.yearlyPrice,
				students: plan.students,
				features: plan.features || [],
				status: plan.status,
				subscribers: plan.subscribers,
			});
			return acc;
		}, {});
		return Object.values(grouped);
	},
	getSubscriptionStatus: (campusId) =>
		request(`/admin/subscriptions/status?campusId=${campusId}`),
	purchaseSubscription: (planName, campusId) =>
		request("/admin/subscriptions/purchase", {
			method: "POST",
			body: { planName, campusId },
		}),
	getBillingSummary: () => request("/admin/billing/summary"),
	getApprovals: () => request("/admin/approvals"),
	approveRequest: (id) =>
		request(`/admin/approvals/${id}/approve`, { method: "POST" }),
	rejectRequest: (id, reason) =>
		request(`/admin/approvals/${id}/reject`, {
			method: "POST",
			body: { reason },
		}),
};

export {
	adminApi,
	authApi,
	clearAuthSession,
	getAccessToken,
	getStoredUser,
	studentApi,
	teacherApi,
};
