const APP_STATES = Object.freeze({
  LANDING: "landing",
  LOGIN: "login",
  APP: "app",
});

const ROLES = Object.freeze({
  STUDENT: "student",
  TEACHER: "teacher",
  ADMIN: "admin",
});

const DEFAULT_ROLE = ROLES.STUDENT;

const PAGES = Object.freeze({
  STUDENT_DASHBOARD: "dashboard",
  STUDENT_PROFILE: "profile",
  WRITTEN_EXAM: "written-exam",
  PRACTICAL_EXAM: "practical-exam",
  TEACHER_DASHBOARD: "teacher-dashboard",
  TEACHER_CLASSROOMS: "teacher-classrooms",
  TEACHER_EXAMS: "teacher-exams",
  TEACHER_RUBRICS: "teacher-rubrics",
  TEACHER_NOTIFICATIONS: "teacher-notifications",
  TEACHER_TRAINING: "teacher-training",
  TEACHER_PROFILE: "teacher-profile",
  TEACHER_REPORTS: "teacher-reports",
  ADMIN_DASHBOARD: "admin-dashboard",
  ADMIN_CAMPUSES: "admin-campuses",
  ADMIN_TEACHERS: "admin-teachers",
  ADMIN_SUBSCRIPTIONS: "admin-subscriptions",
  ADMIN_BILLING: "admin-billing",
  ADMIN_APPROVALS: "admin-approvals",
});

const HOME_PAGE_BY_ROLE = Object.freeze({
  [ROLES.STUDENT]: PAGES.STUDENT_DASHBOARD,
  [ROLES.TEACHER]: PAGES.TEACHER_DASHBOARD,
  [ROLES.ADMIN]: PAGES.ADMIN_DASHBOARD,
});

const NAV_ITEMS_BY_ROLE = Object.freeze({
  [ROLES.STUDENT]: [
    { id: PAGES.STUDENT_DASHBOARD, label: "Dashboard", icon: "dashboard" },
    { id: PAGES.STUDENT_PROFILE, label: "My Profile", icon: "user" },
    { id: PAGES.WRITTEN_EXAM, label: "Theory of Music", icon: "book" },
    { id: PAGES.PRACTICAL_EXAM, label: "Practical Exam", icon: "music" },
  ],
  [ROLES.TEACHER]: [
    { id: PAGES.TEACHER_DASHBOARD, label: "Dashboard", icon: "dashboard" },
    { id: PAGES.TEACHER_PROFILE, label: "My Profile", icon: "user" },
    { id: PAGES.TEACHER_CLASSROOMS, label: "Classrooms", icon: "users" },
    { id: PAGES.TEACHER_EXAMS, label: "Exam Scheduling", icon: "calendar" },
    { id: PAGES.TEACHER_RUBRICS, label: "Rubric Builder", icon: "layers" },
    { id: PAGES.TEACHER_NOTIFICATIONS, label: "Notifications", icon: "bell" },
    { id: PAGES.TEACHER_TRAINING, label: "Training", icon: "graduation" },
    { id: PAGES.TEACHER_REPORTS, label: "Reports", icon: "chart" },
  ],
  [ROLES.ADMIN]: [
    { id: PAGES.ADMIN_DASHBOARD, label: "Dashboard", icon: "dashboard" },
    { id: PAGES.ADMIN_CAMPUSES, label: "Campuses", icon: "building" },
    { id: PAGES.ADMIN_TEACHERS, label: "Teachers", icon: "users" },
    { id: PAGES.ADMIN_SUBSCRIPTIONS, label: "Subscriptions", icon: "card" },
    { id: PAGES.ADMIN_APPROVALS, label: "Approvals", icon: "shield" },
  ],
});

const PAGE_TITLES = Object.freeze({
  [PAGES.STUDENT_DASHBOARD]: "Student Dashboard",
  [PAGES.STUDENT_PROFILE]: "Student Profile",
  [PAGES.WRITTEN_EXAM]: "Theory of Music",
  [PAGES.PRACTICAL_EXAM]: "Practical Exam",
  [PAGES.TEACHER_DASHBOARD]: "Teacher Dashboard",
  [PAGES.TEACHER_CLASSROOMS]: "Teacher Classrooms",
  [PAGES.TEACHER_EXAMS]: "Teacher Exam Scheduling",
  [PAGES.TEACHER_RUBRICS]: "Teacher Rubric Builder",
  [PAGES.TEACHER_NOTIFICATIONS]: "Teacher Notifications",
  [PAGES.TEACHER_TRAINING]: "Teacher Training",
  [PAGES.TEACHER_PROFILE]: "Teacher Profile",
  [PAGES.TEACHER_REPORTS]: "Reporting Suite",
  [PAGES.ADMIN_DASHBOARD]: "Admin Dashboard",
  [PAGES.ADMIN_CAMPUSES]: "Campus Management",
  [PAGES.ADMIN_TEACHERS]: "Teacher Allocation",
  [PAGES.ADMIN_SUBSCRIPTIONS]: "Subscription Plans",
  [PAGES.ADMIN_BILLING]: "Billing & Payments",
  [PAGES.ADMIN_APPROVALS]: "Pending Approvals",
});

const ROLE_LAYOUT_THEMES = Object.freeze({
  [ROLES.STUDENT]: {
    sidebarGradient: "from-indigo-950 via-indigo-900 to-purple-900",
    activeAccentBg: "bg-amber-400 text-indigo-900",
    collapseButtonClass: "bg-indigo-600 hover:bg-indigo-500",
    portalLabel: "Student Portal",
    portalSubColor: "text-indigo-300",
    inactiveNavClass: "text-indigo-200 hover:bg-white/8 hover:text-white",
    logoutClass: "text-indigo-300 hover:bg-red-500/20 hover:text-red-300",
    roleBadgeClass: "bg-indigo-100 text-indigo-700",
    roleEmoji: "👨‍🎓",
  },
  [ROLES.TEACHER]: {
    sidebarGradient: "from-teal-950 via-teal-900 to-cyan-900",
    activeAccentBg: "bg-amber-400 text-teal-900",
    collapseButtonClass: "bg-teal-600 hover:bg-teal-500",
    portalLabel: "Teacher Portal",
    portalSubColor: "text-teal-300",
    inactiveNavClass: "text-teal-200 hover:bg-white/8 hover:text-white",
    logoutClass: "text-teal-300 hover:bg-red-500/20 hover:text-red-300",
    roleBadgeClass: "bg-teal-100 text-teal-700",
    roleEmoji: "👩‍🏫",
  },
  [ROLES.ADMIN]: {
    sidebarGradient: "from-amber-950 via-orange-900 to-red-900",
    activeAccentBg: "bg-white text-amber-900",
    collapseButtonClass: "bg-amber-600 hover:bg-amber-500",
    portalLabel: "Admin Portal",
    portalSubColor: "text-amber-300",
    inactiveNavClass: "text-amber-200 hover:bg-white/8 hover:text-white",
    logoutClass: "text-amber-300 hover:bg-red-500/20 hover:text-red-300",
    roleBadgeClass: "bg-amber-100 text-amber-700",
    roleEmoji: "🛡️",
  },
});

const VALID_ROLE_SET = new Set(Object.values(ROLES));

const normalizeRole = (role) => (VALID_ROLE_SET.has(role) ? role : DEFAULT_ROLE);

export {
  APP_STATES,
  DEFAULT_ROLE,
  HOME_PAGE_BY_ROLE,
  NAV_ITEMS_BY_ROLE,
  PAGE_TITLES,
  PAGES,
  ROLE_LAYOUT_THEMES,
  ROLES,
  normalizeRole,
};
