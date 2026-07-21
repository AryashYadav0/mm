import { useState } from "react";
import {
	User,
	MapPin,
	BookOpen,
	Calendar,
	Hash,
	Building2,
	GraduationCap,
	Mail,
	Phone,
	UserCheck,
	ChevronDown,
	ChevronUp,
	Check,
	Edit3,
	Camera,
	Music,
	Shield,
	FileText,
	Star,
} from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import { studentApi } from "../../lib/apiClient";

const DEFAULT_STUDENT_DATA = {
	name: "Student",
	id: "",
	campus: "",
	class: "",
	section: "",
	board: "",
	instrument: "Piano",
	instrumentType: "Keyboard",
	enrollmentDate: "",
	semester: "",
	email: "",
	parentName: "",
	phone: "",
	parentEmail: "",
};

const DEFAULT_INSTRUMENTS = [
	{ id: "singing", name: "Singing", icon: "🎤" },
	{ id: "flute", name: "Flute", icon: "🎵" },
	{ id: "drum", name: "Drum", icon: "🥁" },
	{ id: "piano", name: "Piano", icon: "🎹" },
];

const StudentProfile = () => {
	const [selectedInstrument, setSelectedInstrument] = useState(
		DEFAULT_STUDENT_DATA.instrument.toLowerCase(),
	);
	const [editingInstrument, setEditingInstrument] = useState(false);
	const [savingInstrument, setSavingInstrument] = useState(false);
	const { data: profileData, error: profileError } = useFetch(
		studentApi.getProfile,
		{
			onSuccess: (data) => {
				if (data?.studentData?.instrument) {
					setSelectedInstrument(data.studentData.instrument.toLowerCase());
				}
			},
		},
	);
	const resolvedStudentData = profileData?.studentData || DEFAULT_STUDENT_DATA;
	const resolvedPastPerformance = profileData?.pastPerformance || [];
	const resolvedCurriculum = profileData?.curriculum || [];
	const resolvedInstruments = profileData?.instruments || DEFAULT_INSTRUMENTS;
	const resolvedCertificates = profileData?.certificates || [];
	const [expandedUnit, setExpandedUnit] = useState("Unit 3");
	const [showCerts, setShowCerts] = useState(false);
	const statusColors = {
		Completed: "bg-emerald-100 text-emerald-700",
		"In Progress": "bg-amber-100 text-amber-700",
		"Not Started": "bg-gray-100 text-gray-500",
	};
	const statusDot = {
		Completed: "bg-emerald-500",
		"In Progress": "bg-amber-500",
		"Not Started": "bg-gray-400",
	};
	return (
		<div className="max-w-7xl mx-auto space-y-6">
			{profileError && (
				<div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
					Unable to load latest student profile data. Please retry.
				</div>
			)}
			{/* Header Card */}
			<div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 rounded-2xl p-6 lg:p-8 text-white relative overflow-hidden">
				<div className="absolute inset-0 opacity-10">
					<div className="absolute -right-20 -top-20 w-60 h-60 rounded-full bg-white" />
					<div className="absolute -left-10 -bottom-10 w-40 h-40 rounded-full bg-white" />
					<div className="absolute right-1/3 bottom-0 w-32 h-32 rounded-full bg-white" />
				</div>
				<div className="relative flex flex-col md:flex-row items-center md:items-start gap-6">
					{/* Avatar */}
					<div className="relative group">
						<div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-4xl font-bold shadow-xl ring-4 ring-white/20">
							AM
						</div>
						<button className="absolute -bottom-2 -right-2 w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
							<Camera className="w-4 h-4 text-indigo-600" />
						</button>
					</div>

					<div className="text-center md:text-left flex-1">
						<h1 className="text-2xl lg:text-3xl font-bold">
							{resolvedStudentData.name}
						</h1>
						<div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-2">
							<span className="flex items-center gap-1.5 text-indigo-200 text-sm">
								<Hash className="w-3.5 h-3.5" /> {resolvedStudentData.id}
							</span>
							<span className="flex items-center gap-1.5 text-indigo-200 text-sm">
								<MapPin className="w-3.5 h-3.5" /> {resolvedStudentData.campus}
							</span>
						</div>
						<div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-3">
							<span className="px-3 py-1 bg-white/15 rounded-full text-xs font-medium backdrop-blur-sm">
								{resolvedStudentData.class}
							</span>
							<span className="px-3 py-1 bg-white/15 rounded-full text-xs font-medium backdrop-blur-sm">
								Section {resolvedStudentData.section}
							</span>
							<span className="px-3 py-1 bg-white/15 rounded-full text-xs font-medium backdrop-blur-sm">
								{resolvedStudentData.board}
							</span>
							<span className="px-3 py-1 bg-amber-400/20 text-amber-300 rounded-full text-xs font-medium backdrop-blur-sm border border-amber-400/30">
								🎹{" "}
								{resolvedInstruments.find((i) => i.id === selectedInstrument)
									?.name || "Piano"}{" "}
								({resolvedStudentData.instrumentType || "Keyboard"})
							</span>
						</div>
					</div>

					<div className="hidden lg:flex flex-col items-end gap-2 text-sm">
						<span className="flex items-center gap-2 text-indigo-200">
							<Calendar className="w-4 h-4" /> Enrolled:{" "}
							{resolvedStudentData.enrollmentDate}
						</span>
						<span className="flex items-center gap-2 text-indigo-200">
							<BookOpen className="w-4 h-4" /> {resolvedStudentData.semester}
						</span>
					</div>
				</div>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
				{/* Left Column */}
				<div className="space-y-6">
					{/* Basic Details */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<User className="w-5 h-5 text-indigo-600" />
							<h3 className="font-bold text-gray-800">Basic Details</h3>
							<span className="ml-auto" title="Non-editable">
								<Shield className="w-4 h-4 text-gray-400" />
							</span>
						</div>
						<div className="p-5 space-y-4">
							{[
								{
									label: "Full Name",
									value: resolvedStudentData.name,
									icon: User,
								},
								{
									label: "Student ID",
									value: resolvedStudentData.id,
									icon: Hash,
								},
								{
									label: "Campus/Board",
									value: `${resolvedStudentData.campus} / ${resolvedStudentData.board}`,
									icon: Building2,
								},
								{
									label: "Class / Grade",
									value: resolvedStudentData.class,
									icon: GraduationCap,
								},
								{
									label: "Section",
									value: `Section ${resolvedStudentData.section}`,
									icon: BookOpen,
								},
								{
									label: "Semester / Session",
									value: resolvedStudentData.semester,
									icon: Calendar,
								},
								{
									label: "Login ID (Email)",
									value: resolvedStudentData.email,
									icon: Mail,
								},
								{
									label: "Parent/Guardian Name",
									value: resolvedStudentData.parentName,
									icon: UserCheck,
								},
								{
									label: "Parent/Guardian Contact Number",
									value: resolvedStudentData.phone,
									icon: Phone,
								},
								{
									label: "Parent/Guardian Email",
									value: resolvedStudentData.parentEmail,
									icon: Mail,
								},
							].map((field) => (
								<div key={field.label} className="flex items-start gap-3">
									<div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0 mt-0.5">
										<field.icon className="w-4 h-4 text-indigo-500" />
									</div>
									<div className="min-w-0 flex-1">
										<p className="text-xs text-gray-400 uppercase tracking-wider font-medium">
											{field.label}
										</p>
										<p className="text-sm text-gray-800 font-medium mt-0.5 truncate">
											{field.value}
										</p>
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Certificates */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<button
							onClick={() => setShowCerts(!showCerts)}
							className="w-full p-5 flex items-center gap-2 hover:bg-gray-50 transition-colors"
						>
							<Star className="w-5 h-5 text-amber-500" />
							<h3 className="font-bold text-gray-800">Certificates</h3>
							<span className="ml-auto text-xs bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full font-medium">
								{resolvedCertificates.length}
							</span>
							{showCerts ? (
								<ChevronUp className="w-4 h-4 text-gray-400" />
							) : (
								<ChevronDown className="w-4 h-4 text-gray-400" />
							)}
						</button>
						{showCerts && (
							<div className="px-5 pb-5 space-y-3 animate-fade-in">
								{resolvedCertificates.map((cert) => (
									<div
										key={cert.id}
										className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200"
									>
										<div className="flex items-center justify-between">
											<div>
												<p className="text-sm font-semibold text-gray-800">
													{cert.level} · {cert.quarter}
												</p>
												<p className="text-xs text-gray-500">
													{cert.instrument} · {cert.date}
												</p>
												<p className="text-[10px] text-gray-400 mt-1 font-mono">
													{cert.id}
												</p>
											</div>
											<span
												className={`text-xs px-2 py-1 rounded-lg font-medium ${cert.status === "Ready" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-600"}`}
											>
												{cert.status}
											</span>
										</div>
									</div>
								))}
							</div>
						)}
					</div>
				</div>

				{/* Middle Column */}
				<div className="space-y-6">
					{/* Instrument Selection */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<Music className="w-5 h-5 text-indigo-600" />
							<h3 className="font-bold text-gray-800">Instrument Selection</h3>
							<button
								onClick={() => setEditingInstrument(!editingInstrument)}
								className="ml-auto p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-600 transition-colors"
							>
								<Edit3 className="w-4 h-4" />
							</button>
						</div>
						<div className="p-5">
							<div className="grid grid-cols-2 gap-3">
								{resolvedInstruments.map((inst) => {
									const isSelected = selectedInstrument === inst.id;
									return (
										<button
											key={inst.id}
											onClick={() =>
												editingInstrument && setSelectedInstrument(inst.id)
											}
											disabled={!editingInstrument}
											className={`relative p-4 rounded-xl border-2 transition-all duration-200 text-center
                        ${isSelected ? "border-indigo-500 bg-indigo-50 shadow-md shadow-indigo-500/10" : editingInstrument ? "border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/50 cursor-pointer" : "border-gray-100 bg-gray-50 opacity-60"}`}
										>
											{isSelected && (
												<div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center">
													<Check className="w-3 h-3 text-white" />
												</div>
											)}
											<div className="text-3xl mb-2">{inst.icon}</div>
											<p
												className={`text-sm font-semibold ${isSelected ? "text-indigo-700" : "text-gray-600"}`}
											>
												{inst.name}
											</p>
										</button>
									);
								})}
							</div>
							{editingInstrument && (
								<div className="mt-4 flex gap-2 animate-fade-in">
									<button
										onClick={async () => {
											setSavingInstrument(true);
											try {
												const instrumentName = resolvedInstruments.find(
													(item) => item.id === selectedInstrument,
												)?.name;
												if (instrumentName) {
													await studentApi.updateInstrument(instrumentName);
												}
												setEditingInstrument(false);
											} catch {
												setEditingInstrument(false);
											} finally {
												setSavingInstrument(false);
											}
										}}
										className="flex-1 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
									>
										{savingInstrument ? "Saving..." : "Save Selection"}
									</button>
									<button
										onClick={() => {
											setEditingInstrument(false);
											setSelectedInstrument(
												resolvedStudentData.instrument.toLowerCase(),
											);
										}}
										className="px-4 py-2 border border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
									>
										Cancel
									</button>
								</div>
							)}
							<p className="text-xs text-gray-400 mt-3 flex items-center gap-1">
								<Edit3 className="w-3 h-3" /> Click the edit icon to change your
								instrument preference
							</p>
						</div>
					</div>

					{/* Past Performance */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<GraduationCap className="w-5 h-5 text-indigo-600" />
							<h3 className="font-bold text-gray-800">Academic History</h3>
							<span className="ml-auto" title="Read-only">
								<Shield className="w-4 h-4 text-gray-400" />
							</span>
						</div>
						<div className="overflow-x-auto">
							<table className="w-full text-sm">
								<thead>
									<tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
										<th className="px-5 py-3 text-left font-semibold">
											Semester
										</th>
										<th className="px-3 py-3 text-center font-semibold">
											Theory
										</th>
										<th className="px-3 py-3 text-center font-semibold">
											Practical
										</th>
										<th className="px-3 py-3 text-center font-semibold">
											Grade
										</th>
										<th className="px-3 py-3 text-center font-semibold">
											Status
										</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-gray-50">
									{resolvedPastPerformance.map((sem) => (
										<tr
											key={sem.semester}
											className="hover:bg-gray-50 transition-colors"
										>
											<td className="px-5 py-3 font-medium text-gray-700">
												{sem.semester}
											</td>
											<td className="px-3 py-3 text-center">
												{sem.theory ? (
													<span
														className={`font-semibold ${sem.theory >= 80 ? "text-emerald-600" : sem.theory >= 60 ? "text-amber-600" : "text-red-600"}`}
													>
														{sem.theory}%
													</span>
												) : (
													"-"
												)}
											</td>
											<td className="px-3 py-3 text-center">
												{sem.practical ? (
													<span
														className={`font-semibold ${sem.practical >= 80 ? "text-emerald-600" : sem.practical >= 60 ? "text-amber-600" : "text-red-600"}`}
													>
														{sem.practical}%
													</span>
												) : (
													"-"
												)}
											</td>
											<td className="px-3 py-3 text-center">
												<span
													className={`font-bold ${sem.grade !== "-" ? "text-indigo-600" : "text-gray-400"}`}
												>
													{sem.grade}
												</span>
											</td>
											<td className="px-3 py-3 text-center">
												<span
													className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[sem.status]}`}
												>
													{sem.status}
												</span>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</div>
				</div>

				{/* Right Column - Curriculum */}
				<div className="space-y-6">
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<BookOpen className="w-5 h-5 text-indigo-600" />
							<h3 className="font-bold text-gray-800">Assigned Curriculum</h3>
							<span className="ml-auto" title="View-only">
								<Shield className="w-4 h-4 text-gray-400" />
							</span>
						</div>
						<div className="p-4 space-y-3">
							{/* Overall progress */}
							<div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 mb-4">
								<div className="flex justify-between items-center mb-2">
									<span className="text-xs text-indigo-600 font-semibold uppercase tracking-wider">
										Overall Syllabus Progress
									</span>
									<span className="text-sm font-bold text-indigo-700">53%</span>
								</div>
								<div className="w-full h-2 bg-indigo-200 rounded-full overflow-hidden">
									<div
										className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all"
										style={{ width: "53%" }}
									/>
								</div>
							</div>

							{resolvedCurriculum.map((unit) => {
								const isExpanded = expandedUnit === unit.unit;
								return (
									<div
										key={unit.unit}
										className="border border-gray-100 rounded-xl overflow-hidden"
									>
										<button
											onClick={() =>
												setExpandedUnit(isExpanded ? null : unit.unit)
											}
											className="w-full p-4 flex items-center gap-3 hover:bg-gray-50 transition-colors text-left"
										>
											<div
												className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${statusDot[unit.status]}`}
											/>
											<div className="flex-1 min-w-0">
												<div className="flex items-center gap-2">
													<span className="text-xs text-gray-400 font-medium">
														{unit.unit}
													</span>
													<span
														className={`text-xs px-1.5 py-0.5 rounded font-medium ${statusColors[unit.status]}`}
													>
														{unit.status}
													</span>
												</div>
												<p className="text-sm font-semibold text-gray-800 truncate">
													{unit.title}
												</p>
											</div>
											<div className="flex items-center gap-2 flex-shrink-0">
												<span className="text-xs text-gray-500 font-medium">
													{unit.progress}%
												</span>
												{isExpanded ? (
													<ChevronUp className="w-4 h-4 text-gray-400" />
												) : (
													<ChevronDown className="w-4 h-4 text-gray-400" />
												)}
											</div>
										</button>
										{isExpanded && (
											<div className="px-4 pb-4 space-y-3 animate-fade-in border-t border-gray-50">
												{/* Progress bar */}
												<div className="mt-3">
													<div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
														<div
															className={`h-full rounded-full transition-all duration-500 ${unit.progress === 100 ? "bg-emerald-500" : unit.progress > 0 ? "bg-amber-500" : "bg-gray-300"}`}
															style={{ width: `${unit.progress}%` }}
														/>
													</div>
												</div>
												{/* Topics */}
												<div>
													<p className="text-xs text-gray-400 uppercase font-semibold tracking-wider mb-2">
														Topics
													</p>
													<div className="flex flex-wrap gap-1.5">
														{unit.topics.map((topic) => (
															<span
																key={topic}
																className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-lg"
															>
																{topic}
															</span>
														))}
													</div>
												</div>
												{/* Resources */}
												<div>
													<p className="text-xs text-gray-400 uppercase font-semibold tracking-wider mb-2">
														Resources
													</p>
													<div className="space-y-1.5">
														{unit.resources.map((res) => (
															<div
																key={res}
																className="flex items-center gap-2 text-xs text-indigo-600"
															>
																<FileText className="w-3 h-3" />
																<span className="hover:underline cursor-pointer">
																	{res}
																</span>
															</div>
														))}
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
			</div>
		</div>
	);
};
export { StudentProfile };
