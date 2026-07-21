import { useState } from "react";
import {
	TrendingUp,
	Award,
	Target,
	Clock,
	BookOpen,
	Music,
	Lock,
	CheckCircle2,
	AlertCircle,
	ChevronRight,
	BarChart3,
	Calendar,
	Zap,
	FileText,
} from "lucide-react";
import {
	BarChart,
	Bar,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
	Legend,
	Area,
	AreaChart,
} from "recharts";
import { DashboardHero, StatCard } from "../../components/common";
import { useFetch } from "../../hooks/useFetch";
import { studentApi } from "../../lib/apiClient";

const DEFAULT_EXAM_PROGRESS = {
	monthly: {
		cycle: "Monthly",
		questions: 10,
		attempts: 0,
		latestScore: 0,
		bestScore: 0,
		maxScore: 10,
		passingScore: 6,
		status: "Not Started",
		lastAttemptDate: "-",
		passed: false,
	},
	quarterly: {
		cycle: "Quarterly",
		questions: 25,
		attempts: 0,
		latestScore: 0,
		bestScore: 0,
		maxScore: 25,
		passingScore: 15,
		status: "Not Started",
		lastAttemptDate: "-",
		passed: false,
	},
	halfYearly: {
		cycle: "Half-Yearly",
		questions: 50,
		attempts: 0,
		latestScore: 0,
		bestScore: 0,
		maxScore: 50,
		passingScore: 30,
		status: "Not Started",
		lastAttemptDate: "-",
		passed: false,
	},
	yearly: {
		cycle: "Yearly",
		questions: 72,
		attempts: 0,
		latestScore: 0,
		bestScore: 0,
		maxScore: 72,
		passingScore: 43,
		status: "Not Started",
		lastAttemptDate: "-",
		passed: false,
	},
};

const DEFAULT_PRACTICAL_PROGRESS = {
	stage1: {
		name: "Tune Matching",
		status: "Not Started",
		score: 0,
		attempts: 0,
		maxAttempts: 15,
		minAttempts: 10,
	},
	stage2: {
		name: "Sight Reading",
		status: "Locked",
		score: 0,
		attempts: 0,
		maxAttempts: 15,
		minAttempts: 10,
	},
	stage3: {
		name: "Aural Test",
		status: "Locked",
		score: 0,
		attempts: 0,
		maxAttempts: 15,
		minAttempts: 10,
	},
};

const StudentDashboard = ({ onNavigate }) => {
	const [activeTab, setActiveTab] = useState("all");
	const { data: dashboardData, error: dashboardError } = useFetch(
		studentApi.getDashboard,
	);
	const examProgress = dashboardData?.examProgress || DEFAULT_EXAM_PROGRESS;
	const practicalProgress =
		dashboardData?.practicalProgress || DEFAULT_PRACTICAL_PROGRESS;
	const performanceData = Array.isArray(dashboardData?.performanceData)
		? dashboardData.performanceData
		: [];
	const attemptHistory = Array.isArray(dashboardData?.attemptHistory)
		? dashboardData.attemptHistory
		: [];
	const cycleComparisonData = Array.isArray(dashboardData?.cycleComparisonData)
		? dashboardData.cycleComparisonData
		: [];
	const certificates = Array.isArray(dashboardData?.certificates)
		? dashboardData.certificates
		: [];
	const examEntries = Object.values(examProgress);
	const practicalEntries = Object.values(practicalProgress);
	const totalTheoryScore = Math.round(
		((examProgress.monthly.bestScore / examProgress.monthly.maxScore) * 100 +
			(examProgress.quarterly.bestScore / examProgress.quarterly.maxScore) *
				100 +
			(examProgress.halfYearly.bestScore / examProgress.halfYearly.maxScore) *
				100) /
			3,
	);
	const practicalAverage = Math.round(
		practicalEntries.reduce(
			(total, stage) => total + (Number(stage.score) || 0),
			0,
		) / Math.max(practicalEntries.length, 1),
	);
	const completedExamCount =
		examEntries.filter((exam) => Number(exam.attempts) > 0).length +
		practicalEntries.filter((stage) => stage.status === "Completed").length;
	const totalExamCount = examEntries.length + practicalEntries.length;
	const statusIcon = {
		Completed: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
		"In Progress": <Clock className="w-4 h-4 text-amber-500" />,
		"Not Started": <AlertCircle className="w-4 h-4 text-gray-400" />,
		Locked: <Lock className="w-4 h-4 text-gray-400" />,
		Available: <Zap className="w-4 h-4 text-indigo-500" />,
	};
	const statusBadge = {
		Completed: "bg-emerald-100 text-emerald-700",
		"In Progress": "bg-amber-100 text-amber-700",
		"Not Started": "bg-gray-100 text-gray-500",
		Locked: "bg-gray-100 text-gray-400",
		Available: "bg-indigo-100 text-indigo-700",
	};
	const studentStats = [
		{
			title: "Theory Average",
			value: `${totalTheoryScore}%`,
			change: "+7%",
			changeTone: "positive",
			icon: BookOpen,
			iconGradient: "from-indigo-500 to-indigo-600",
		},
		{
			title: "Practical Score",
			value: `${practicalAverage}%`,
			change: "+5%",
			changeTone: "positive",
			icon: Music,
			iconGradient: "from-purple-500 to-purple-600",
		},
		{
			title: "Exams Completed",
			value: `${completedExamCount}/${totalExamCount}`,
			change: "3 remaining",
			changeTone: "neutral",
			icon: Target,
			iconGradient: "from-emerald-500 to-emerald-600",
		},
		{
			title: "Certificates",
			value: certificates.length.toString(),
			change: "1 ready",
			changeTone: "positive",
			icon: Award,
			iconGradient: "from-amber-500 to-amber-600",
		},
	];
	const filteredAttempts =
		activeTab === "all"
			? attemptHistory
			: activeTab === "theory"
				? attemptHistory.filter((a) => a.cycle !== "Practical")
				: attemptHistory.filter((a) => a.cycle === "Practical");
	return (
		<div className="max-w-7xl mx-auto space-y-6">
			{dashboardError && (
				<div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
					Unable to load latest dashboard data. Please retry.
				</div>
			)}
			{/* Welcome Banner */}
			<DashboardHero
				title="Welcome back, Arjun! 🎵"
				subtitle="Here's your learning progress for Semester 2 (2025-26)"
				gradientClass="from-indigo-600 via-purple-600 to-pink-500"
				actions={[
					{
						id: "written",
							label: "Take Theory of Music",
						icon: BookOpen,
						onClick: () => onNavigate("written-exam"),
					},
					{
						id: "practical",
						label: "Practice Room",
						icon: Music,
						onClick: () => onNavigate("practical-exam"),
					},
				]}
			/>

			{/* Stats Cards */}
			<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
				{studentStats.map((stat) => (
					<StatCard
						key={stat.title}
						title={stat.title}
						value={stat.value}
						icon={stat.icon}
						iconGradient={stat.iconGradient}
						change={stat.change}
						changeTone={stat.changeTone}
					/>
				))}
			</div>

			{/* Main Grid */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
				{/* Left: Progress + Analytics */}
				<div className="lg:col-span-2 space-y-6">
					{/* Theory Exam Progress */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center justify-between">
							<div className="flex items-center gap-2">
								<BarChart3 className="w-5 h-5 text-indigo-600" />
								<h3 className="font-bold text-gray-800">
									Theory Exam Progress
								</h3>
							</div>
							<span className="text-xs text-gray-400">4 exam cycles</span>
						</div>
						<div className="overflow-x-auto">
							<table className="w-full text-sm">
								<thead>
									<tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
										<th className="px-5 py-3 text-left font-semibold">Cycle</th>
										<th className="px-3 py-3 text-center font-semibold">
											Questions
										</th>
										<th className="px-3 py-3 text-center font-semibold">
											Attempts
										</th>
										<th className="px-3 py-3 text-center font-semibold">
											Latest
										</th>
										<th className="px-3 py-3 text-center font-semibold">
											Best
										</th>
										<th className="px-3 py-3 text-center font-semibold">
											Status
										</th>
										<th className="px-3 py-3 text-center font-semibold">
											Result
										</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-gray-50">
									{examEntries.map((exam) => (
										<tr
											key={exam.cycle}
											className="hover:bg-gray-50 transition-colors"
										>
											<td className="px-5 py-4">
												<div className="flex items-center gap-2">
													{statusIcon[exam.status]}
													<span className="font-semibold text-gray-700">
														{exam.cycle}
													</span>
												</div>
											</td>
											<td className="px-3 py-4 text-center text-gray-600">
												{exam.questions}
											</td>
											<td className="px-3 py-4 text-center">
												<span className="font-semibold text-indigo-600">
													{exam.attempts}
												</span>
											</td>
											<td className="px-3 py-4 text-center">
												{exam.attempts > 0 ? (
													<span className="font-semibold text-gray-700">
														{exam.latestScore}/{exam.maxScore}
													</span>
												) : (
													"-"
												)}
											</td>
											<td className="px-3 py-4 text-center">
												{exam.attempts > 0 ? (
													<span className="font-bold text-emerald-600">
														{exam.bestScore}/{exam.maxScore}
													</span>
												) : (
													"-"
												)}
											</td>
											<td className="px-3 py-4 text-center">
												<span
													className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusBadge[exam.status]}`}
												>
													{exam.status}
												</span>
											</td>
											<td className="px-3 py-4 text-center">
												{exam.attempts > 0 ? (
													<span
														className={`text-xs px-2 py-1 rounded-full font-bold ${exam.passed ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
													>
														{exam.passed ? "PASS" : "FAIL"}
													</span>
												) : (
													<span className="text-gray-400 text-xs">—</span>
												)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</div>

					{/* Performance Analytics */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<TrendingUp className="w-5 h-5 text-indigo-600" />
							<h3 className="font-bold text-gray-800">Performance Trends</h3>
						</div>
						<div className="p-5">
							<ResponsiveContainer width="100%" height={280}>
								<AreaChart data={performanceData}>
									<defs>
										<linearGradient
											id="colorTheory"
											x1="0"
											y1="0"
											x2="0"
											y2="1"
										>
											<stop
												offset="5%"
												stopColor="#6366f1"
												stopOpacity={0.15}
											/>
											<stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
										</linearGradient>
										<linearGradient
											id="colorPractical"
											x1="0"
											y1="0"
											x2="0"
											y2="1"
										>
											<stop
												offset="5%"
												stopColor="#a855f7"
												stopOpacity={0.15}
											/>
											<stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
										</linearGradient>
									</defs>
									<CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
									<XAxis
										dataKey="month"
										tick={{ fill: "#94a3b8", fontSize: 12 }}
										axisLine={false}
										tickLine={false}
									/>
									<YAxis
										domain={[50, 100]}
										tick={{ fill: "#94a3b8", fontSize: 12 }}
										axisLine={false}
										tickLine={false}
									/>
									<Tooltip
										contentStyle={{
											backgroundColor: "#1e1b4b",
											border: "none",
											borderRadius: "12px",
											color: "#fff",
											fontSize: "12px",
											padding: "12px 16px",
										}}
										itemStyle={{ color: "#e2e8f0" }}
									/>
									<Legend
										wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
									/>
									<Area
										type="monotone"
										dataKey="theory"
										name="Theory"
										stroke="#6366f1"
										strokeWidth={2.5}
										fill="url(#colorTheory)"
										dot={{ fill: "#6366f1", strokeWidth: 2 }}
									/>
									<Area
										type="monotone"
										dataKey="practical"
										name="Practical"
										stroke="#a855f7"
										strokeWidth={2.5}
										fill="url(#colorPractical)"
										dot={{ fill: "#a855f7", strokeWidth: 2 }}
									/>
								</AreaChart>
							</ResponsiveContainer>
						</div>
					</div>

					{/* Cycle Comparison */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<BarChart3 className="w-5 h-5 text-indigo-600" />
							<h3 className="font-bold text-gray-800">Exam Cycle Comparison</h3>
						</div>
						<div className="p-5">
							<ResponsiveContainer width="100%" height={220}>
								<BarChart data={cycleComparisonData} barCategoryGap="30%">
									<CartesianGrid
										strokeDasharray="3 3"
										stroke="#f1f5f9"
										vertical={false}
									/>
									<XAxis
										dataKey="cycle"
										tick={{ fill: "#94a3b8", fontSize: 11 }}
										axisLine={false}
										tickLine={false}
									/>
									<YAxis
										domain={[0, 100]}
										tick={{ fill: "#94a3b8", fontSize: 11 }}
										axisLine={false}
										tickLine={false}
									/>
									<Tooltip
										contentStyle={{
											backgroundColor: "#1e1b4b",
											border: "none",
											borderRadius: "12px",
											color: "#fff",
											fontSize: "12px",
										}}
									/>
									<Bar
										dataKey="score"
										name="Score %"
										fill="#6366f1"
										radius={[8, 8, 0, 0]}
									/>
								</BarChart>
							</ResponsiveContainer>
						</div>
					</div>
				</div>

				{/* Right Column */}
				<div className="space-y-6">
					{/* Exam Access Panel */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<Zap className="w-5 h-5 text-indigo-600" />
							<h3 className="font-bold text-gray-800">Exam Access</h3>
						</div>
						<div className="p-4 space-y-3">
							{/* Written Exams */}
							<p className="text-xs text-gray-400 uppercase tracking-wider font-semibold px-1">
								Theory Exams
							</p>
							{examEntries.map((exam) => {
								const available =
									exam.status === "Not Started" ||
									exam.status === "In Progress";
								const completed = exam.status === "Completed";
								return (
									<button
										key={exam.cycle}
										onClick={() => available && onNavigate("written-exam")}
										disabled={!available}
										className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all text-left
                      ${available ? "bg-indigo-50 hover:bg-indigo-100 cursor-pointer border border-indigo-200" : completed ? "bg-emerald-50 border border-emerald-200" : "bg-gray-50 border border-gray-200 opacity-50"}`}
									>
										<div
											className={`w-8 h-8 rounded-lg flex items-center justify-center
                      ${available ? "bg-indigo-600 text-white" : completed ? "bg-emerald-600 text-white" : "bg-gray-300 text-gray-500"}`}
										>
											<BookOpen className="w-4 h-4" />
										</div>
										<div className="flex-1 min-w-0">
											<p className="text-sm font-semibold text-gray-700">
												{exam.cycle}
											</p>
											<p className="text-xs text-gray-500">
												{exam.questions} questions
											</p>
										</div>
										<span
											className={`text-xs px-2 py-1 rounded-full font-medium ${available ? "bg-indigo-100 text-indigo-700" : completed ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-400"}`}
										>
											{available
												? "Available"
												: completed
													? "Completed"
													: "Locked"}
										</span>
									</button>
								);
							})}

							{/* Practical Exams */}
							<p className="text-xs text-gray-400 uppercase tracking-wider font-semibold px-1 mt-4">
								Practical Exams
							</p>
							{practicalEntries.map((stage, i) => {
								const available = stage.status === "In Progress";
								const completed = stage.status === "Completed";
								const locked = stage.status === "Locked";
								return (
									<button
										key={stage.name}
										onClick={() => !locked && onNavigate("practical-exam")}
										disabled={locked}
										className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all text-left
                      ${available ? "bg-purple-50 hover:bg-purple-100 border border-purple-200" : completed ? "bg-emerald-50 border border-emerald-200" : "bg-gray-50 border border-gray-200 opacity-50"}`}
									>
										<div
											className={`w-8 h-8 rounded-lg flex items-center justify-center
                      ${available ? "bg-purple-600 text-white" : completed ? "bg-emerald-600 text-white" : "bg-gray-300 text-gray-500"}`}
										>
											{locked ? (
												<Lock className="w-4 h-4" />
											) : (
												<Music className="w-4 h-4" />
											)}
										</div>
										<div className="flex-1 min-w-0">
											<p className="text-sm font-semibold text-gray-700">
												Stage {i + 1}: {stage.name}
											</p>
											<p className="text-xs text-gray-500">
												{completed
													? `Score: ${stage.score}%`
													: locked
														? "Complete previous stage"
														: `${stage.attempts} attempts`}
											</p>
										</div>
										<span
											className={`text-xs px-2 py-1 rounded-full font-medium ${statusBadge[stage.status] || "bg-gray-100 text-gray-400"}`}
										>
											{stage.status}
										</span>
									</button>
								);
							})}
						</div>
					</div>

					{/* Attempt History */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<Calendar className="w-5 h-5 text-indigo-600" />
							<h3 className="font-bold text-gray-800">Recent Attempts</h3>
						</div>
						{/* Tabs */}
						<div className="px-5 pt-3 flex gap-1 border-b border-gray-100">
							{["all", "theory", "practical"].map((tab) => (
								<button
									key={tab}
									onClick={() => setActiveTab(tab)}
									className={`px-3 py-2 text-xs font-medium rounded-t-lg transition-colors capitalize
                    ${activeTab === tab ? "bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600" : "text-gray-500 hover:text-gray-700"}`}
								>
									{tab}
								</button>
							))}
						</div>
						<div className="p-4 space-y-2 max-h-80 overflow-auto">
							{filteredAttempts.map((attempt) => (
								<div
									key={attempt.id}
									className="p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors"
								>
									<div className="flex items-center justify-between">
										<div>
											<p className="text-sm font-semibold text-gray-700">
												{attempt.exam}
											</p>
											<p className="text-xs text-gray-400">
												{attempt.date} · {attempt.time}
											</p>
										</div>
										<div className="text-right">
											<p className="text-sm font-bold text-gray-800">
												{attempt.score}
											</p>
											<span
												className={`text-xs px-2 py-0.5 rounded-full font-medium ${attempt.status === "Pass" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
											>
												{attempt.status}
											</span>
										</div>
									</div>
									{/* Score bar */}
									<div className="mt-2 w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
										<div
											className={`h-full rounded-full transition-all ${attempt.percentage >= 75 ? "bg-emerald-500" : attempt.percentage >= 50 ? "bg-amber-500" : "bg-red-500"}`}
											style={{ width: `${attempt.percentage}%` }}
										/>
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Quick Links */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-2">
						{[
							{ label: "View Certificates", icon: Award, page: "profile" },
							{ label: "View Curriculum", icon: FileText, page: "profile" },
							{ label: "Exam History", icon: Calendar, page: "dashboard" },
						].map((link) => (
							<button
								key={link.label}
								onClick={() => onNavigate(link.page)}
								className="w-full p-3 rounded-xl hover:bg-gray-50 flex items-center gap-3 transition-colors text-left group"
							>
								<link.icon className="w-4 h-4 text-indigo-500" />
								<span className="text-sm font-medium text-gray-700 flex-1">
									{link.label}
								</span>
								<ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
							</button>
						))}
					</div>
				</div>
			</div>
		</div>
	);
};
export { StudentDashboard };
