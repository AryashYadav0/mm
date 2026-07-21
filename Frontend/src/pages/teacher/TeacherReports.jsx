import { useState } from "react";
import {
	BarChart3,
	TrendingUp,
	Users,
	FileText,
	Download,
	Award,
	BookOpen,
	Target,
	Calendar,
	Clock,
	ChevronDown,
	ChevronUp,
	User,
	Filter,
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
	LineChart,
	Line,
} from "recharts";
import { StatCard, TabNavigation } from "../../components/common";
import { useFetch } from "../../hooks/useFetch";
import { teacherApi } from "../../lib/apiClient";

const DEFAULT_TEACHER_PROGRESS_STATS = {
	classesAssigned: 0,
	totalStudents: 0,
	classesConducted: 0,
	avgStudentGrowth: "0%",
	examsConducted: 0,
	examPassRate: 0,
	trainingCompleted: 0,
	materialsUploaded: 0,
};

const TeacherReports = () => {
	const { data: reportsData, error: reportsError } = useFetch(
		teacherApi.getReports,
	);
	const classPerformanceData = Array.isArray(reportsData?.classPerformanceData)
		? reportsData.classPerformanceData
		: [];
	const examResultsSummary = Array.isArray(reportsData?.examResultsSummary)
		? reportsData.examResultsSummary
		: [];
	const studentDetailedReport = Array.isArray(
		reportsData?.studentDetailedReport,
	)
		? reportsData.studentDetailedReport
		: [];
	const teacherProgressStats =
		reportsData?.teacherProgressStats || DEFAULT_TEACHER_PROGRESS_STATS;
	const monthlyTeacherActivity = Array.isArray(
		reportsData?.monthlyTeacherActivity,
	)
		? reportsData.monthlyTeacherActivity
		: [];
	const [activeTab, setActiveTab] = useState("results");
	const [classFilter, setClassFilter] = useState("all");
	const [expandedStudent, setExpandedStudent] = useState(null);
	const tabs = [
		{ id: "results", label: "Result Reports", icon: BarChart3 },
		{ id: "class", label: "Class Reports", icon: Users },
		{ id: "student", label: "Student Reports", icon: User },
		{ id: "teacher", label: "Teacher Progress", icon: TrendingUp },
	];
	const teacherProgressCards = [
		{
			label: "Classes Assigned",
			value: teacherProgressStats.classesAssigned,
			icon: BookOpen,
			iconGradient: "from-teal-500 to-teal-600",
		},
		{
			label: "Total Students",
			value: teacherProgressStats.totalStudents,
			icon: Users,
			iconGradient: "from-indigo-500 to-indigo-600",
		},
		{
			label: "Classes Conducted",
			value: teacherProgressStats.classesConducted,
			icon: Calendar,
			iconGradient: "from-purple-500 to-purple-600",
		},
		{
			label: "Avg Student Growth",
			value: teacherProgressStats.avgStudentGrowth,
			icon: TrendingUp,
			iconGradient: "from-emerald-500 to-emerald-600",
		},
		{
			label: "Exams Conducted",
			value: teacherProgressStats.examsConducted,
			icon: FileText,
			iconGradient: "from-amber-500 to-amber-600",
		},
		{
			label: "Exam Pass Rate",
			value: `${teacherProgressStats.examPassRate}%`,
			icon: Target,
			iconGradient: "from-cyan-500 to-cyan-600",
		},
		{
			label: "Training Completed",
			value: teacherProgressStats.trainingCompleted,
			icon: Award,
			iconGradient: "from-pink-500 to-rose-600",
		},
		{
			label: "Materials Uploaded",
			value: teacherProgressStats.materialsUploaded,
			icon: FileText,
			iconGradient: "from-blue-500 to-blue-600",
		},
	];
	const filteredStudents =
		classFilter === "all"
			? studentDetailedReport
			: studentDetailedReport.filter((s) => s.class === classFilter);
	const renderResults = () => (
		<div className="space-y-6">
			{/* Exam Results Summary */}
			<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
				<div className="p-5 border-b border-gray-100 flex items-center justify-between">
					<div className="flex items-center gap-2">
						<Award className="w-5 h-5 text-teal-600" />
						<h3 className="font-bold text-gray-800">Exam Results Summary</h3>
					</div>
					<button className="px-3 py-1.5 bg-teal-50 text-teal-700 rounded-lg text-xs font-medium hover:bg-teal-100 flex items-center gap-1">
						<Download className="w-3 h-3" /> Export PDF
					</button>
				</div>
				<div className="overflow-x-auto">
					<table className="w-full text-sm">
						<thead>
							<tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
								<th className="px-5 py-3 text-left font-semibold">Exam</th>
								<th className="px-3 py-3 text-center font-semibold">Date</th>
								<th className="px-3 py-3 text-center font-semibold">
									Students
								</th>
								<th className="px-3 py-3 text-center font-semibold">
									Avg Score
								</th>
								<th className="px-3 py-3 text-center font-semibold">
									Pass Rate
								</th>
								<th className="px-3 py-3 text-center font-semibold">
									Top Score
								</th>
								<th className="px-3 py-3 text-center font-semibold">Lowest</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-50">
							{examResultsSummary.map((exam) => (
								<tr
									key={`${exam.exam}-${exam.date}`}
									className="hover:bg-gray-50 transition-colors"
								>
									<td className="px-5 py-4 font-semibold text-gray-700">
										{exam.exam}
									</td>
									<td className="px-3 py-4 text-center text-gray-600">
										{exam.date}
									</td>
									<td className="px-3 py-4 text-center text-gray-600">
										{exam.students}
									</td>
									<td className="px-3 py-4 text-center">
										<span
											className={`font-bold ${exam.avgScore >= 80 ? "text-emerald-600" : exam.avgScore >= 60 ? "text-amber-600" : "text-red-600"}`}
										>
											{exam.avgScore}%
										</span>
									</td>
									<td className="px-3 py-4 text-center">
										<span
											className={`text-xs px-2.5 py-1 rounded-full font-bold ${exam.passRate >= 90 ? "bg-emerald-100 text-emerald-700" : exam.passRate >= 75 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}
										>
											{exam.passRate}%
										</span>
									</td>
									<td className="px-3 py-4 text-center font-semibold text-emerald-600">
										{exam.topScore}%
									</td>
									<td className="px-3 py-4 text-center font-semibold text-red-500">
										{exam.lowest}%
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>

			{/* Performance Trend */}
			<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
				<div className="p-5 border-b border-gray-100 flex items-center gap-2">
					<TrendingUp className="w-5 h-5 text-teal-600" />
					<h3 className="font-bold text-gray-800">Class Performance Trends</h3>
				</div>
				<div className="p-5">
					<ResponsiveContainer width="100%" height={320}>
						<AreaChart data={classPerformanceData}>
							<defs>
								<linearGradient id="color7b" x1="0" y1="0" x2="0" y2="1">
									<stop offset="5%" stopColor="#14b8a6" stopOpacity={0.15} />
									<stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
								</linearGradient>
								<linearGradient id="color8a" x1="0" y1="0" x2="0" y2="1">
									<stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
									<stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
								</linearGradient>
								<linearGradient id="color6c" x1="0" y1="0" x2="0" y2="1">
									<stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15} />
									<stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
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
							<Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
							<Area
								type="monotone"
								dataKey="Grade 7B"
								stroke="#14b8a6"
								strokeWidth={2.5}
								fill="url(#color7b)"
								dot={{ fill: "#14b8a6", strokeWidth: 2 }}
							/>
							<Area
								type="monotone"
								dataKey="Grade 8A"
								stroke="#6366f1"
								strokeWidth={2.5}
								fill="url(#color8a)"
								dot={{ fill: "#6366f1", strokeWidth: 2 }}
							/>
							<Area
								type="monotone"
								dataKey="Grade 6C"
								stroke="#f59e0b"
								strokeWidth={2.5}
								fill="url(#color6c)"
								dot={{ fill: "#f59e0b", strokeWidth: 2 }}
							/>
						</AreaChart>
					</ResponsiveContainer>
				</div>
			</div>
		</div>
	);
	const renderClassReports = () => (
		<div className="space-y-6">
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
				{[
					{
						cls: "Grade 7B - Piano Basics",
						students: 28,
						avg: 85,
						pass: 92,
						attendance: 92,
						improvement: "+5%",
					},
					{
						cls: "Grade 8A - Advanced Piano",
						students: 22,
						avg: 83,
						pass: 86,
						attendance: 88,
						improvement: "+4%",
					},
					{
						cls: "Grade 6C - Music Fundamentals",
						students: 32,
						avg: 78,
						pass: 88,
						attendance: 85,
						improvement: "+6%",
					},
				].map((cls) => (
					<div
						key={cls.cls}
						className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
					>
						<div className="p-5 bg-gradient-to-r from-teal-500 to-cyan-600 text-white">
							<h3 className="font-bold">{cls.cls}</h3>
							<p className="text-teal-200 text-sm mt-0.5">
								{cls.students} students enrolled
							</p>
						</div>
						<div className="p-5 space-y-3">
							{[
								{
									label: "Class Average",
									value: `${cls.avg}%`,
									color: cls.avg >= 80 ? "text-emerald-600" : "text-amber-600",
								},
								{
									label: "Pass Percentage",
									value: `${cls.pass}%`,
									color: cls.pass >= 90 ? "text-emerald-600" : "text-amber-600",
								},
								{
									label: "Avg Attendance",
									value: `${cls.attendance}%`,
									color:
										cls.attendance >= 85 ? "text-emerald-600" : "text-red-600",
								},
								{
									label: "Improvement",
									value: cls.improvement,
									color: "text-emerald-600",
								},
							].map((m) => (
								<div
									key={m.label}
									className="flex justify-between items-center p-2 rounded-lg hover:bg-gray-50"
								>
									<span className="text-sm text-gray-600">{m.label}</span>
									<span className={`text-sm font-bold ${m.color}`}>
										{m.value}
									</span>
								</div>
							))}
							<button className="w-full py-2 bg-teal-50 text-teal-700 rounded-xl text-sm font-medium hover:bg-teal-100 transition-colors flex items-center justify-center gap-2">
								<Download className="w-4 h-4" /> Export Report
							</button>
						</div>
					</div>
				))}
			</div>

			{/* Class Comparison */}
			<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
				<div className="p-5 border-b border-gray-100 flex items-center gap-2">
					<BarChart3 className="w-5 h-5 text-teal-600" />
					<h3 className="font-bold text-gray-800">Class Comparison</h3>
				</div>
				<div className="p-5">
					<ResponsiveContainer width="100%" height={280}>
						<BarChart
							data={[
								{
									metric: "Avg Score",
									"Grade 7B": 85,
									"Grade 8A": 83,
									"Grade 6C": 78,
								},
								{
									metric: "Pass Rate",
									"Grade 7B": 92,
									"Grade 8A": 86,
									"Grade 6C": 88,
								},
								{
									metric: "Attendance",
									"Grade 7B": 92,
									"Grade 8A": 88,
									"Grade 6C": 85,
								},
							]}
							barCategoryGap="25%"
						>
							<CartesianGrid
								strokeDasharray="3 3"
								stroke="#f1f5f9"
								vertical={false}
							/>
							<XAxis
								dataKey="metric"
								tick={{ fill: "#94a3b8", fontSize: 12 }}
								axisLine={false}
								tickLine={false}
							/>
							<YAxis
								domain={[0, 100]}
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
								}}
							/>
							<Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
							<Bar dataKey="Grade 7B" fill="#14b8a6" radius={[6, 6, 0, 0]} />
							<Bar dataKey="Grade 8A" fill="#6366f1" radius={[6, 6, 0, 0]} />
							<Bar dataKey="Grade 6C" fill="#f59e0b" radius={[6, 6, 0, 0]} />
						</BarChart>
					</ResponsiveContainer>
				</div>
			</div>
		</div>
	);
	const renderStudentReports = () => (
		<div className="space-y-6">
			{/* Filter */}
			<div className="flex items-center gap-3 flex-wrap">
				<div className="flex items-center gap-2">
					<Filter className="w-4 h-4 text-gray-500" />
					<span className="text-sm text-gray-500 font-medium">
						Filter by class:
					</span>
				</div>
				{["all", "Grade 7B", "Grade 8A"].map((f) => (
					<button
						key={f}
						onClick={() => setClassFilter(f)}
						className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${classFilter === f ? "bg-teal-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
					>
						{f === "all" ? "All Classes" : f}
					</button>
				))}
				<button className="ml-auto px-3 py-1.5 bg-teal-50 text-teal-700 rounded-lg text-xs font-medium hover:bg-teal-100 flex items-center gap-1">
					<Download className="w-3 h-3" /> Export All
				</button>
			</div>

			{/* Student Detail Cards */}
			<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
				<div className="p-5 border-b border-gray-100 flex items-center gap-2">
					<User className="w-5 h-5 text-teal-600" />
					<h3 className="font-bold text-gray-800">
						Individual Student Reports ({filteredStudents.length})
					</h3>
				</div>
				<div className="divide-y divide-gray-50">
					{filteredStudents.map((student) => {
						const isExpanded = expandedStudent === student.id;
						return (
							<div
								key={student.id}
								className="hover:bg-gray-50/50 transition-colors"
							>
								<button
									onClick={() =>
										setExpandedStudent(isExpanded ? null : student.id)
									}
									className="w-full p-4 flex items-center gap-4 text-left"
								>
									<div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
										{student.name
											.split(" ")
											.map((n) => n[0])
											.join("")}
									</div>
									<div className="flex-1 min-w-0">
										<div className="flex items-center gap-2">
											<p className="text-sm font-semibold text-gray-800">
												{student.name}
											</p>
											<span className="text-xs text-gray-400">
												{student.id}
											</span>
										</div>
										<p className="text-xs text-gray-500">
											{student.class} · Grade:{" "}
											<span className="font-bold text-teal-600">
												{student.grade}
											</span>
										</p>
									</div>
									<div className="hidden sm:flex items-center gap-4 text-center">
										<div>
											<p
												className={`text-sm font-bold ${student.theory >= 80 ? "text-emerald-600" : student.theory >= 60 ? "text-amber-600" : "text-red-600"}`}
											>
												{student.theory}%
											</p>
											<p className="text-[10px] text-gray-400">Theory</p>
										</div>
										<div>
											<p
												className={`text-sm font-bold ${student.practical >= 80 ? "text-emerald-600" : student.practical >= 60 ? "text-amber-600" : "text-red-600"}`}
											>
												{student.practical}%
											</p>
											<p className="text-[10px] text-gray-400">Practical</p>
										</div>
										<div>
											<p
												className={`text-sm font-bold ${student.attendance >= 85 ? "text-emerald-600" : "text-red-600"}`}
											>
												{student.attendance}%
											</p>
											<p className="text-[10px] text-gray-400">Attend.</p>
										</div>
										<span
											className={`text-xs font-semibold ${student.improvement.startsWith("+") ? "text-emerald-600" : "text-red-600"}`}
										>
											{student.improvement}
										</span>
									</div>
									{isExpanded ? (
										<ChevronUp className="w-4 h-4 text-gray-400" />
									) : (
										<ChevronDown className="w-4 h-4 text-gray-400" />
									)}
								</button>
								{isExpanded && (
									<div className="px-4 pb-4 animate-fade-in">
										<div className="ml-14 space-y-3">
											<div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
												{[
													{
														label: "Theory Score",
														value: `${student.theory}%`,
														color:
															student.theory >= 80
																? "border-emerald-200 bg-emerald-50"
																: "border-amber-200 bg-amber-50",
													},
													{
														label: "Practical Score",
														value: `${student.practical}%`,
														color:
															student.practical >= 80
																? "border-emerald-200 bg-emerald-50"
																: "border-amber-200 bg-amber-50",
													},
													{
														label: "Attendance",
														value: `${student.attendance}%`,
														color:
															student.attendance >= 85
																? "border-emerald-200 bg-emerald-50"
																: "border-red-200 bg-red-50",
													},
													{
														label: "Improvement",
														value: student.improvement,
														color: student.improvement.startsWith("+")
															? "border-emerald-200 bg-emerald-50"
															: "border-red-200 bg-red-50",
													},
												].map((m) => (
													<div
														key={m.label}
														className={`p-3 rounded-xl border text-center ${m.color}`}
													>
														<p className="text-lg font-bold text-gray-800">
															{m.value}
														</p>
														<p className="text-xs text-gray-500">{m.label}</p>
													</div>
												))}
											</div>
											<div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
												<p className="text-xs text-gray-400 uppercase font-semibold mb-1">
													Teacher Remarks
												</p>
												<p className="text-sm text-gray-700">
													{student.remarks}
												</p>
											</div>
											<div className="flex gap-2">
												<button className="px-3 py-1.5 bg-teal-50 text-teal-700 rounded-lg text-xs font-medium hover:bg-teal-100 flex items-center gap-1">
													<Download className="w-3 h-3" /> Export PDF
												</button>
												<button className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-medium hover:bg-indigo-100 flex items-center gap-1">
													<FileText className="w-3 h-3" /> Share Report
												</button>
											</div>
										</div>
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
	const renderTeacherProgress = () => (
		<div className="space-y-6">
			{/* Stats Grid */}
			<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
				{teacherProgressCards.map((stat) => (
					<StatCard
						key={stat.label}
						title={stat.label}
						value={stat.value}
						icon={stat.icon}
						iconGradient={stat.iconGradient}
					/>
				))}
			</div>

			{/* Activity Chart */}
			<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
				<div className="p-5 border-b border-gray-100 flex items-center gap-2">
					<BarChart3 className="w-5 h-5 text-teal-600" />
					<h3 className="font-bold text-gray-800">
						Monthly Activity Breakdown
					</h3>
				</div>
				<div className="p-5">
					<ResponsiveContainer width="100%" height={300}>
						<BarChart data={monthlyTeacherActivity} barCategoryGap="20%">
							<CartesianGrid
								strokeDasharray="3 3"
								stroke="#f1f5f9"
								vertical={false}
							/>
							<XAxis
								dataKey="month"
								tick={{ fill: "#94a3b8", fontSize: 12 }}
								axisLine={false}
								tickLine={false}
							/>
							<YAxis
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
								}}
							/>
							<Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
							<Bar
								dataKey="classes"
								name="Classes"
								fill="#14b8a6"
								radius={[6, 6, 0, 0]}
							/>
							<Bar
								dataKey="exams"
								name="Exams"
								fill="#6366f1"
								radius={[6, 6, 0, 0]}
							/>
							<Bar
								dataKey="materials"
								name="Materials"
								fill="#f59e0b"
								radius={[6, 6, 0, 0]}
							/>
						</BarChart>
					</ResponsiveContainer>
				</div>
			</div>

			{/* Performance Growth Line */}
			<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
				<div className="p-5 border-b border-gray-100 flex items-center gap-2">
					<TrendingUp className="w-5 h-5 text-teal-600" />
					<h3 className="font-bold text-gray-800">
						Student Performance Growth Under Your Teaching
					</h3>
				</div>
				<div className="p-5">
					<ResponsiveContainer width="100%" height={280}>
						<LineChart data={classPerformanceData}>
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
								}}
							/>
							<Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
							<Line
								type="monotone"
								dataKey="Grade 7B"
								stroke="#14b8a6"
								strokeWidth={2.5}
								dot={{ fill: "#14b8a6" }}
							/>
							<Line
								type="monotone"
								dataKey="Grade 8A"
								stroke="#6366f1"
								strokeWidth={2.5}
								dot={{ fill: "#6366f1" }}
							/>
							<Line
								type="monotone"
								dataKey="Grade 6C"
								stroke="#f59e0b"
								strokeWidth={2.5}
								dot={{ fill: "#f59e0b" }}
							/>
						</LineChart>
					</ResponsiveContainer>
				</div>
			</div>

			{/* Summary */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
					<h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
						<Clock className="w-5 h-5 text-teal-600" /> Key Achievements
					</h3>
					<div className="space-y-3">
						{[
							"92% average attendance maintained across all classes",
							"89% exam pass rate \u2014 above platform average of 82%",
							"Avg student score improved by 5.2% this semester",
							"2 professional certifications completed",
							"38 learning materials uploaded and shared",
						].map((item) => (
							<div
								key={item}
								className="flex items-start gap-2 text-sm text-gray-700"
							>
								<span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
									✓
								</span>
								{item}
							</div>
						))}
					</div>
				</div>

				<div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
					<h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
						<Target className="w-5 h-5 text-teal-600" /> Areas for Improvement
					</h3>
					<div className="space-y-3">
						{[
							"Grade 8A attendance can improve from 88% to 90%+",
							"Dev Malhotra needs immediate academic intervention",
							"Schedule more practice sessions for Grade 6C flute class",
							"Complete 'Advanced Pedagogy' training before April",
							"Increase material uploads for Grade 6C (currently lowest)",
						].map((item) => (
							<div
								key={item}
								className="flex items-start gap-2 text-sm text-gray-700"
							>
								<span className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
									!
								</span>
								{item}
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
	return (
		<div className="max-w-7xl mx-auto space-y-6">
			{reportsError && (
				<div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
					Unable to load latest report data. Please retry.
				</div>
			)}
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-2xl font-bold text-gray-800">Reporting Suite</h1>
					<p className="text-sm text-gray-500 mt-0.5">
						Comprehensive analytics and reports for all your classes
					</p>
				</div>
				<button className="px-4 py-2 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors flex items-center gap-2">
					<Download className="w-4 h-4" /> Export All Reports
				</button>
			</div>

			{/* Tab Navigation */}
			<TabNavigation
				tabs={tabs}
				activeTab={activeTab}
				onChange={setActiveTab}
				activeClassName="bg-teal-600 text-white shadow-md"
				hideLabelOnMobile={false}
			/>

			{/* Tab Content */}
			<div className="animate-fade-in">
				{activeTab === "results" && renderResults()}
				{activeTab === "class" && renderClassReports()}
				{activeTab === "student" && renderStudentReports()}
				{activeTab === "teacher" && renderTeacherProgress()}
			</div>
		</div>
	);
};
export { TeacherReports };
