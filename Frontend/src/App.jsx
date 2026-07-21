import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { APP_STATES, PAGES } from "./config/appConfig";
import { Layout } from "./components/Layout";
import { PageLoader } from "./components/common";
import { resolveHomePage, useAuth } from "./hooks/useAuth";

const LandingPage = lazy(() =>
	import("./pages/LandingPage").then((module) => ({
		default: module.LandingPage,
	})),
);
const LoginPage = lazy(() =>
	import("./pages/LoginPage").then((module) => ({ default: module.LoginPage })),
);
const StudentDashboard = lazy(() =>
	import("./pages/student/StudentDashboard").then((module) => ({
		default: module.StudentDashboard,
	})),
);
const StudentProfile = lazy(() =>
	import("./pages/student/StudentProfile").then((module) => ({
		default: module.StudentProfile,
	})),
);
const WrittenExam = lazy(() =>
	import("./pages/student/WrittenExam").then((module) => ({
		default: module.WrittenExam,
	})),
);
const PracticalExam = lazy(() =>
	import("./pages/student/PracticalExam").then((module) => ({
		default: module.PracticalExam,
	})),
);
const TeacherDashboard = lazy(() =>
	import("./pages/teacher/TeacherDashboard").then((module) => ({
		default: module.TeacherDashboard,
	})),
);
const TeacherProfile = lazy(() =>
	import("./pages/teacher/TeacherProfile").then((module) => ({
		default: module.TeacherProfile,
	})),
);
const TeacherReports = lazy(() =>
	import("./pages/teacher/TeacherReports").then((module) => ({
		default: module.TeacherReports,
	})),
);
const AdminDashboard = lazy(() =>
	import("./pages/admin/AdminDashboard").then((module) => ({
		default: module.AdminDashboard,
	})),
);

const PAGE_RENDERERS = {
	[PAGES.STUDENT_DASHBOARD]: ({ onNavigate }) => (
		<StudentDashboard onNavigate={onNavigate} />
	),
	[PAGES.STUDENT_PROFILE]: () => <StudentProfile />,
	[PAGES.WRITTEN_EXAM]: () => <WrittenExam />,
	[PAGES.PRACTICAL_EXAM]: () => <PracticalExam />,
	[PAGES.TEACHER_DASHBOARD]: ({ onNavigate }) => (
		<TeacherDashboard onNavigate={onNavigate} section="overview" />
	),
	[PAGES.TEACHER_CLASSROOMS]: ({ onNavigate }) => (
		<TeacherDashboard onNavigate={onNavigate} section="classrooms" />
	),
	[PAGES.TEACHER_EXAMS]: ({ onNavigate }) => (
		<TeacherDashboard onNavigate={onNavigate} section="exams" />
	),
	[PAGES.TEACHER_RUBRICS]: ({ onNavigate }) => (
		<TeacherDashboard onNavigate={onNavigate} section="rubrics" />
	),
	[PAGES.TEACHER_NOTIFICATIONS]: ({ onNavigate }) => (
		<TeacherDashboard onNavigate={onNavigate} section="notifications" />
	),
	[PAGES.TEACHER_TRAINING]: ({ onNavigate }) => (
		<TeacherDashboard onNavigate={onNavigate} section="training" />
	),
	[PAGES.TEACHER_PROFILE]: () => <TeacherProfile />,
	[PAGES.TEACHER_REPORTS]: () => <TeacherReports />,
	[PAGES.ADMIN_DASHBOARD]: () => <AdminDashboard defaultTab="overview" />,
	[PAGES.ADMIN_CAMPUSES]: () => <AdminDashboard defaultTab="campuses" />,
	[PAGES.ADMIN_TEACHERS]: () => <AdminDashboard defaultTab="teachers" />,
	[PAGES.ADMIN_SUBSCRIPTIONS]: () => <AdminDashboard defaultTab="subscriptions" />,
	[PAGES.ADMIN_APPROVALS]: () => <AdminDashboard defaultTab="approvals" />,
};

function App() {
	const [appState, setAppState] = useState(APP_STATES.LANDING);
	const {
		authBootstrapping,
		currentPage,
		currentUser,
		isAuthenticated,
		login,
		logout,
		selectedRole,
		selectRole,
		setCurrentPage,
	} = useAuth();

	useEffect(() => {
		if (authBootstrapping) {
			return;
		}

		setAppState(isAuthenticated ? APP_STATES.APP : APP_STATES.LANDING);
	}, [authBootstrapping, isAuthenticated]);

	const handleSelectRole = (role) => {
		selectRole(role);
		setAppState(APP_STATES.LOGIN);
	};

	const handleLogin = async ({ email, password }) => {
		await login({ email, password });
		setAppState(APP_STATES.APP);
	};

	const handleLogout = async () => {
		await logout();
		setAppState(APP_STATES.LANDING);
	};

	const renderedPage = useMemo(() => {
		const renderer =
			PAGE_RENDERERS[currentPage] ??
			PAGE_RENDERERS[resolveHomePage(selectedRole)];

		return renderer({ onNavigate: setCurrentPage });
	}, [currentPage, selectedRole, setCurrentPage]);

	if (authBootstrapping) {
		return <PageLoader label="Restoring session..." />;
	}

	if (appState === APP_STATES.LANDING) {
		return (
			<Suspense fallback={<PageLoader label="Loading portal selection..." />}>
				<LandingPage onSelectRole={handleSelectRole} />
			</Suspense>
		);
	}

	if (appState === APP_STATES.LOGIN) {
		return (
			<Suspense fallback={<PageLoader label="Loading login..." />}>
				<LoginPage
					role={selectedRole}
					onBack={() => setAppState(APP_STATES.LANDING)}
					onLogin={handleLogin}
				/>
			</Suspense>
		);
	}

	return (
		<Layout
			currentPage={currentPage}
			onNavigate={setCurrentPage}
			role={selectedRole}
			onLogout={handleLogout}
			currentUser={currentUser}
		>
			<Suspense fallback={<PageLoader label="Loading dashboard..." />}>
				{renderedPage}
			</Suspense>
		</Layout>
	);
}

export { App };
