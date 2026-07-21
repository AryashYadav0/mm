import { useCallback, useEffect, useMemo, useState } from "react";
import {
	DEFAULT_ROLE,
	HOME_PAGE_BY_ROLE,
	normalizeRole,
} from "../config/appConfig";
import { authApi, clearAuthSession, getStoredUser } from "../lib/apiClient";

const resolveHomePage = (role) => HOME_PAGE_BY_ROLE[normalizeRole(role)];

const useAuth = () => {
	const [currentUser, setCurrentUser] = useState(null);
	const [selectedRole, setSelectedRole] = useState(DEFAULT_ROLE);
	const [currentPage, setCurrentPage] = useState(resolveHomePage(DEFAULT_ROLE));
	const [authBootstrapping, setAuthBootstrapping] = useState(true);

	const resetSession = useCallback((role = DEFAULT_ROLE) => {
		const normalizedRole = normalizeRole(role);

		setCurrentUser(null);
		setSelectedRole(normalizedRole);
		setCurrentPage(resolveHomePage(normalizedRole));
	}, []);

	useEffect(() => {
		let active = true;

		const bootstrapSession = async () => {
			const storedUser = getStoredUser();
			if (!storedUser) {
				if (active) {
					setAuthBootstrapping(false);
				}
				return;
			}

			try {
				const user = await authApi.me();
				if (!active) {
					return;
				}

				const normalizedRole = normalizeRole(user.role);
				setCurrentUser(user);
				setSelectedRole(normalizedRole);
				setCurrentPage(resolveHomePage(normalizedRole));
			} catch {
				clearAuthSession();
				if (active) {
					resetSession(DEFAULT_ROLE);
				}
			} finally {
				if (active) {
					setAuthBootstrapping(false);
				}
			}
		};

		bootstrapSession();

		return () => {
			active = false;
		};
	}, [resetSession]);

	const selectRole = useCallback((role) => {
		setSelectedRole(normalizeRole(role));
	}, []);

	const login = useCallback(async ({ email, password }) => {
		const authResult = await authApi.login({ email, password });
		const normalizedRole = normalizeRole(authResult.user.role);

		setCurrentUser(authResult.user);
		setSelectedRole(normalizedRole);
		setCurrentPage(resolveHomePage(normalizedRole));

		return authResult.user;
	}, []);

	const logout = useCallback(async () => {
		try {
			await authApi.logout();
		} finally {
			resetSession(DEFAULT_ROLE);
		}
	}, [resetSession]);

	const isAuthenticated = useMemo(() => Boolean(currentUser), [currentUser]);

	return {
		authBootstrapping,
		currentPage,
		currentUser,
		isAuthenticated,
		login,
		logout,
		selectedRole,
		selectRole,
		setCurrentPage,
	};
};

export { resolveHomePage, useAuth };
