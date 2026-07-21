import { useState } from "react";
import {
	Award,
	BarChart3,
	Bell,
	BookOpen,
	Building2,
	Calendar,
	ChevronLeft,
	CreditCard,
	DollarSign,
	GraduationCap,
	LayoutDashboard,
	Layers,
	LogOut,
	Menu,
	Music,
	Music2,
	Settings,
	Shield,
	User,
	Users,
	X,
} from "lucide-react";
import {
	HOME_PAGE_BY_ROLE,
	NAV_ITEMS_BY_ROLE,
	PAGE_TITLES,
	ROLE_LAYOUT_THEMES,
	normalizeRole,
} from "../config/appConfig";

const NAV_ICON_MAP = {
	dashboard: LayoutDashboard,
	user: User,
	book: BookOpen,
	music: Music,
	chart: BarChart3,
	building: Building2,
	card: CreditCard,
	shield: Shield,
	users: Users,
	money: DollarSign,
	calendar: Calendar,
	layers: Layers,
	bell: Bell,
	graduation: GraduationCap,
};

const getInitials = (name) => {
	const safeName = String(name || "").trim();
	if (!safeName) {
		return "MM";
	}

	return safeName
		.split(" ")
		.filter(Boolean)
		.map((part) => part[0])
		.join("")
		.slice(0, 2)
		.toUpperCase();
};

const USER_INFO_BY_ROLE = {
	student: {
		initials: "ST",
		name: "Student",
		sub: "Music Learner",
		id: "STUDENT",
	},
	teacher: {
		initials: "TC",
		name: "Teacher",
		sub: "Faculty",
		id: "TEACHER",
	},
	admin: {
		initials: "AD",
		name: "Admin",
		sub: "Platform Admin",
		id: "ADMIN",
	},
};

const Layout = ({
	children,
	currentPage,
	onNavigate,
	role,
	onLogout,
	currentUser,
}) => {
	const [collapsed, setCollapsed] = useState(false);
	const [showNotif, setShowNotif] = useState(false);
	const [showPortalMenu, setShowPortalMenu] = useState(false);
	const [mobileOpen, setMobileOpen] = useState(false);

	const normalizedRole = normalizeRole(role);
	const theme = ROLE_LAYOUT_THEMES[normalizedRole];
	const navItems = NAV_ITEMS_BY_ROLE[normalizedRole] ?? [];
	const fallbackUserAvatar = USER_INFO_BY_ROLE[normalizedRole];
	const currentUserDisplayName = String(currentUser?.displayName || "").trim();
	const userAvatar = currentUser
		? {
				initials:
					getInitials(currentUserDisplayName) || fallbackUserAvatar.initials,
				name: currentUser.displayName || fallbackUserAvatar.name,
				sub:
					normalizedRole === "student"
						? `${currentUser.metadata?.class || "Class"} · ${currentUser.metadata?.instrument || "Instrument"}`
						: normalizedRole === "teacher"
							? `${currentUser.metadata?.majorInstrument || "Instrument"} · ${currentUser.metadata?.yearsOfExperience || "-"} Yrs Exp`
							: currentUser.metadata?.role || fallbackUserAvatar.sub,
				id: currentUser.externalId || fallbackUserAvatar.id,
			}
		: fallbackUserAvatar;
	const notifications = Array.isArray(currentUser?.metadata?.notifications)
		? currentUser.metadata.notifications
		: [];
	const unreadCount = notifications.filter(
		(notification) => !notification.read,
	).length;
	const pageTitle =
		PAGE_TITLES[currentPage] ??
		PAGE_TITLES[HOME_PAGE_BY_ROLE[normalizedRole]] ??
		"Dashboard";
	const portalLabel = theme.portalLabel;
	const portalOptions = [
		{
			id: normalizedRole,
			label: portalLabel,
		},
	];

	const handleNav = (pageId) => {
		onNavigate(pageId);
		setMobileOpen(false);
	};

	const handlePortalChange = () => {
		setShowPortalMenu(false);
	};

	const handleLogout = async () => {
		setShowNotif(false);
		setMobileOpen(false);
		await onLogout();
	};

	const SidebarContent = () => (
		<>
			<div className="p-5 flex items-center gap-3 border-b border-white/10">
				<div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-lg">
					<Music2 className="w-6 h-6 text-white" />
				</div>
				{!collapsed && (
					<div className="animate-fade-in">
						<h1 className="text-lg font-bold text-white leading-tight">
							Music Masters
						</h1>
						<p
							className={`text-[10px] ${theme.portalSubColor} uppercase tracking-wider`}
						>
							{theme.portalLabel}
						</p>
					</div>
				)}
			</div>

			<nav className="mt-4 flex-1 px-3 space-y-1">
				{navItems.map((item) => {
					const Icon = NAV_ICON_MAP[item.icon] ?? LayoutDashboard;
					const isActive = currentPage === item.id;

					return (
						<button
							key={item.id}
							onClick={() => handleNav(item.id)}
							className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-200 group
                ${
									isActive
										? "bg-white/15 text-white shadow-md shadow-black/10"
										: theme.inactiveNavClass
								}`}
						>
							<div
								className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-all
                ${isActive ? theme.activeAccentBg : "bg-white/8 group-hover:bg-white/12"}`}
							>
								<Icon className="w-[18px] h-[18px]" />
							</div>
							{!collapsed && (
								<span className="text-sm font-medium">{item.label}</span>
							)}
							{isActive && !collapsed && (
								<div className="ml-auto w-1.5 h-6 bg-amber-400 rounded-full" />
							)}
						</button>
					);
				})}
			</nav>

			<div className="px-3 mb-2">
				<button
					onClick={handleLogout}
					className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-200 group ${theme.logoutClass}`}
				>
					<div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-white/8 group-hover:bg-red-500/20">
						<LogOut className="w-[18px] h-[18px]" />
					</div>
					{!collapsed && <span className="text-sm font-medium">Sign Out</span>}
				</button>
			</div>

			{!collapsed && (
				<div className="p-4 mx-3 mb-4 rounded-xl bg-white/8 border border-white/10">
					<div className="flex items-center gap-3">
						<div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm shadow">
							{userAvatar.initials}
						</div>
						<div className="min-w-0">
							<p className="text-white text-sm font-semibold truncate">
								{userAvatar.name}
							</p>
							<p className={`${theme.portalSubColor} text-xs truncate`}>
								{userAvatar.id}
							</p>
						</div>
					</div>
				</div>
			)}
		</>
	);

	return (
		<div className="flex h-screen bg-gray-50 overflow-hidden">
			<aside
				className={`hidden lg:flex flex-col ${
					collapsed ? "w-[76px]" : "w-[260px]"
				} bg-gradient-to-b ${theme.sidebarGradient} transition-all duration-300 flex-shrink-0 relative`}
			>
				<SidebarContent />
				<button
					onClick={() => setCollapsed((previous) => !previous)}
					className={`absolute -right-3 top-20 w-6 h-6 ${theme.collapseButtonClass} rounded-full flex items-center justify-center text-white shadow-md transition-colors z-10`}
				>
					<ChevronLeft
						className={`w-3.5 h-3.5 transition-transform ${collapsed ? "rotate-180" : ""}`}
					/>
				</button>
			</aside>

			{mobileOpen && (
				<div className="lg:hidden fixed inset-0 z-50 flex">
					<div
						className="absolute inset-0 bg-black/50"
						onClick={() => setMobileOpen(false)}
					/>
					<aside
						className={`relative w-[260px] flex flex-col bg-gradient-to-b ${theme.sidebarGradient} shadow-2xl`}
					>
						<button
							onClick={() => setMobileOpen(false)}
							className="absolute top-4 right-4 text-white/60 hover:text-white"
						>
							<X className="w-5 h-5" />
						</button>
						<SidebarContent />
					</aside>
				</div>
			)}

			<div className="flex-1 flex flex-col min-w-0 overflow-hidden">
				<header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6 flex-shrink-0 shadow-sm">
					<div className="flex items-center gap-3">
						<button
							onClick={() => setMobileOpen(true)}
							className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
						>
							<Menu className="w-5 h-5 text-gray-600" />
						</button>
						<div>
							<h2 className="text-lg font-bold text-gray-800">{pageTitle}</h2>
							<p className="text-xs text-gray-400 hidden sm:block">
								Academic Year 2025-26 · Semester 2
							</p>
						</div>
					</div>

					<div className="flex items-center gap-2">
						<span
							className={`hidden md:flex text-xs px-3 py-1 rounded-full font-medium ${theme.roleBadgeClass}`}
						>
							{theme.roleEmoji}{" "}
							{normalizedRole.charAt(0).toUpperCase() + normalizedRole.slice(1)}
						</span>

						<div className="relative">
							<button
								onClick={() => setShowNotif((previous) => !previous)}
								className="p-2 rounded-lg hover:bg-gray-100 relative transition-colors"
							>
								<Bell className="w-5 h-5 text-gray-600" />
								{unreadCount > 0 && (
									<span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] text-white flex items-center justify-center font-bold">
										{unreadCount}
									</span>
								)}
							</button>

							{showNotif && (
								<div className="absolute right-0 top-12 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 animate-fade-in overflow-hidden">
									<div className="p-4 border-b bg-gray-50 flex justify-between items-center">
										<h3 className="font-bold text-gray-800">Notifications</h3>
										<span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium">
											{unreadCount} new
										</span>
									</div>
									<div className="max-h-80 overflow-auto">
										{notifications.map((notification) => (
											<div
												key={notification.id}
												className={`p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors
                          ${
														!notification.read
															? "bg-indigo-50/50 border-l-2 border-l-indigo-500"
															: ""
													}`}
											>
												<div className="flex items-start gap-3">
													<div
														className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
															!notification.read
																? "bg-indigo-500"
																: "bg-gray-300"
														}`}
													/>
													<div>
														<p
															className={`text-sm ${
																!notification.read
																	? "text-gray-800 font-medium"
																	: "text-gray-600"
															}`}
														>
															{notification.message}
														</p>
														<p className="text-xs text-gray-400 mt-1">
															{notification.time}
														</p>
													</div>
												</div>
											</div>
										))}
									</div>
									<div className="p-3 bg-gray-50 text-center">
										<button className="text-sm text-indigo-600 font-medium hover:text-indigo-800">
											View All Notifications
										</button>
									</div>
								</div>
							)}
						</div>

						<button className="p-2 rounded-lg hover:bg-gray-100 transition-colors hidden sm:flex">
							<Award className="w-5 h-5 text-gray-600" />
						</button>
						<button className="p-2 rounded-lg hover:bg-gray-100 transition-colors hidden sm:flex">
							<Settings className="w-5 h-5 text-gray-600" />
						</button>

						<div className="w-px h-8 bg-gray-200 mx-1 hidden sm:block" />
						<div className="relative">
							<button
								onClick={() => {
									setShowPortalMenu(!showPortalMenu);
									setShowNotif(false);
								}}
								className="p-2 rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-2"
							>
								<Building2 className="w-5 h-5 text-gray-600" />
								<span className="hidden md:block text-sm text-gray-600">
									{portalLabel}
								</span>
							</button>
							{showPortalMenu && (
								<div className="absolute right-0 top-12 w-56 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
									<div className="p-3 border-b bg-gray-50">
										<p className="text-sm font-semibold text-gray-800">
											Switch Portal
										</p>
										<p className="text-xs text-gray-500">
											Choose a portal to continue
										</p>
									</div>
									<div className="divide-y divide-gray-100">
										{portalOptions.map((option) => (
											<button
												key={option.id}
												onClick={() => handlePortalChange(option.id)}
												className={`w-full text-left px-4 py-3 transition-colors hover:bg-gray-100 ${option.id === role ? "bg-gray-50 text-gray-700 font-semibold" : "text-gray-600"}`}
											>
												{option.label}
											</button>
										))}
									</div>
								</div>
							)}
						</div>
						<div className="flex items-center gap-2 pl-1">
							<div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm shadow">
								{userAvatar.initials}
							</div>
							<div className="hidden md:block">
								<p className="text-sm font-semibold text-gray-700 leading-tight">
									{userAvatar.name}
								</p>
								<p className="text-[11px] text-gray-400">{userAvatar.sub}</p>
							</div>
						</div>
					</div>
				</header>

				<main className="flex-1 overflow-auto p-4 lg:p-6">
					<div className="animate-fade-in">{children}</div>
				</main>
			</div>

			{showNotif && (
				<div
					className="fixed inset-0 z-40"
					onClick={() => setShowNotif(false)}
				/>
			)}
		</div>
	);
};

export { Layout };
