import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
	Users,
	BookOpen,
	Calendar,
	Clock,
	Plus,
	ChevronRight,
	AlertTriangle,
	Bell,
	Send,
	Music,
	Layers,
	TrendingUp,
	Award,
	FileText,
	Wifi,
	WifiOff,
	MonitorSmartphone,
	Megaphone,
	GraduationCap,
	Trash2,
	Edit3,
	Eye,
	Download,
	BarChart3,
	UserCheck,
	AlertCircle,
	CheckCircle2,
	X,
} from "lucide-react";
import { PAGES } from "../../config/appConfig";
import { DashboardHero, StatCard } from "../../components/common";
import { useFetch } from "../../hooks/useFetch";
import { teacherApi } from "../../lib/apiClient";
const TAB_PAGE_BY_ID = Object.freeze({
	overview: PAGES.TEACHER_DASHBOARD,
	classrooms: PAGES.TEACHER_CLASSROOMS,
	exams: PAGES.TEACHER_EXAMS,
	rubrics: PAGES.TEACHER_RUBRICS,
	notifications: PAGES.TEACHER_NOTIFICATIONS,
	training: PAGES.TEACHER_TRAINING,
});

const resolveTeacherSection = (section) =>
	Object.hasOwn(TAB_PAGE_BY_ID, section) ? section : "overview";

const EXAM_CYCLE_RULES = {
	Monthly: {
		label: "Monthly",
		questions: 10,
		frequency: "Monthly (if no higher cycle)",
		attempts: "1 only",
		defaultDurationMinutes: 15,
	},
	Quarterly: {
		label: "Quarterly",
		questions: 25,
		frequency: "Every 3 months",
		attempts: "1 only",
		defaultDurationMinutes: 40,
	},
	"Half-Yearly": {
		label: "Half-Yearly",
		questions: 50,
		frequency: "Every 6 months",
		attempts: "1 only",
		defaultDurationMinutes: 75,
	},
	Yearly: {
		label: "Yearly",
		questions: 72,
		frequency: "Annual - highest priority",
		attempts: "1 only",
		defaultDurationMinutes: 120,
	},
};

const EXAM_CYCLE_PRIORITY = "Yearly > Half-Yearly > Quarterly > Monthly";

const CLASSROOM_BOARD_OPTIONS = ["CBSE", "ICSE", "IB", "State Board"];
const CLASSROOM_INSTRUMENT_OPTIONS = [
	"Piano",
	"Guitar",
	"Violin",
	"Drums",
	"Vocal",
];
const CLASSROOM_MODE_OPTIONS = ["Online", "Offline", "Hybrid"];
const CLASSROOM_REQUIRED_FIELDS = [
	"board",
	"instrument",
	"grade",
	"section",
	"mode",
	"capacity",
	"schedule",
];
const CLASSROOM_FIELD_LABELS = {
	name: "Classroom Name",
	board: "Board",
	instrument: "Instrument",
	grade: "Grade",
	section: "Section",
	mode: "Mode",
	capacity: "Student Capacity",
	schedule: "Schedule",
};
const DEFAULT_CLASSROOM_FORM = {
	name: "",
	board: "",
	instrument: "",
	grade: "",
	section: "",
	mode: "",
	capacity: "",
	schedule: "",
};
const CLASSROOM_FORM_FIELDS = [
	{
		name: "name",
		label: CLASSROOM_FIELD_LABELS.name,
		placeholder: "e.g., Grade 9A - Piano Advanced",
		type: "text",
		optional: true,
	},
	{
		name: "board",
		label: CLASSROOM_FIELD_LABELS.board,
		placeholder: "Select board",
		type: "select",
		options: CLASSROOM_BOARD_OPTIONS,
	},
	{
		name: "instrument",
		label: CLASSROOM_FIELD_LABELS.instrument,
		placeholder: "Select instrument",
		type: "select",
		options: CLASSROOM_INSTRUMENT_OPTIONS,
	},
	{
		name: "grade",
		label: CLASSROOM_FIELD_LABELS.grade,
		placeholder: "e.g., Grade 9",
		type: "text",
	},
	{
		name: "section",
		label: CLASSROOM_FIELD_LABELS.section,
		placeholder: "e.g., A",
		type: "text",
	},
	{
		name: "mode",
		label: CLASSROOM_FIELD_LABELS.mode,
		placeholder: "Select mode",
		type: "select",
		options: CLASSROOM_MODE_OPTIONS,
	},
	{
		name: "capacity",
		label: CLASSROOM_FIELD_LABELS.capacity,
		placeholder: "e.g., 30",
		type: "number",
	},
	{
		name: "schedule",
		label: CLASSROOM_FIELD_LABELS.schedule,
		placeholder: "e.g., Mon, Wed, Fri - 10:00-10:45 AM",
		type: "text",
	},
];

const getTrimmedClassroomValue = (form, field) =>
	String(form[field] ?? "").trim();

const validateClassroomForm = (form) => {
	const errors = {};

	CLASSROOM_REQUIRED_FIELDS.forEach((field) => {
		if (!getTrimmedClassroomValue(form, field)) {
			errors[field] = `${CLASSROOM_FIELD_LABELS[field]} is required.`;
		}
	});

	const capacityValue = getTrimmedClassroomValue(form, "capacity");
	const capacityNumber = Number(capacityValue);
	if (
		capacityValue &&
		(!Number.isInteger(capacityNumber) || capacityNumber <= 0)
	) {
		errors.capacity = "Student Capacity must be a positive whole number.";
	}

	return errors;
};

const getClassroomDisplayName = (form) =>
	getTrimmedClassroomValue(form, "name") ||
	`${getTrimmedClassroomValue(form, "grade")} ${getTrimmedClassroomValue(
		form,
		"section",
	)} - ${getTrimmedClassroomValue(form, "instrument")}`;

const buildExamFormState = ({ classroom = null, rubricId = "" } = {}) => {
	const initialCycle = "Monthly";
	const cycleRule = EXAM_CYCLE_RULES[initialCycle];

	return {
		title: classroom ? `${classroom.name} ${cycleRule.label} Theory Exam` : `${cycleRule.label} Theory Exam`,
		classId: classroom?.id || "",
		className: classroom?.name || "",
		board: classroom?.board || "",
		type: "Theory",
		cycle: initialCycle,
		date: "",
		time: "",
		duration: cycleRule.defaultDurationMinutes,
		maxMarks: cycleRule.questions,
		rubricId,
		gradingMode: "Automatic",
		status: "ACTIVE",
		totalStudents: classroom?.enrolled ?? 0,
		submitted: 0,
	};
};

const getAssignedCoordinator = (source) => {
	const coordinator =
		source?.assignedCoordinator ||
		source?.assignedCoordinatorName ||
		source?.coordinator ||
		source?.coordinatorName ||
		source?.teacherInfo?.assignedCoordinator ||
		source?.teacherInfo?.coordinator;

	if (typeof coordinator === "string") {
		return coordinator.trim();
	}

	if (coordinator?.name) {
		return String(coordinator.name).trim();
	}

	return "";
};

const TeacherDashboard = ({ onNavigate, section = "overview" }) => {
	const [classrooms, setClassrooms] = useState([]);
	const [scheduledExams, setScheduledExams] = useState([]);
	const [rubrics, setRubrics] = useState([]);
	const [trainingPrograms, setTrainingPrograms] = useState([]);
	const [notificationLog, setNotificationLog] = useState([]);
	const [assignedCoordinator, setAssignedCoordinator] = useState("Not assigned");
	const [actionError, setActionError] = useState("");
	const activeTab = resolveTeacherSection(section);
	const [selectedClassroom, setSelectedClassroom] = useState(null);
	const [showCreateClass, setShowCreateClass] = useState(false);
	const [isCreateClassClosing, setIsCreateClassClosing] = useState(false);
	const [isCreatingClassroom, setIsCreatingClassroom] = useState(false);
	const [deletingClassroomId, setDeletingClassroomId] = useState("");
	const [classroomDeleteToast, setClassroomDeleteToast] = useState(null);
	const [classroomForm, setClassroomForm] = useState(DEFAULT_CLASSROOM_FORM);
	const [classroomFormTouched, setClassroomFormTouched] = useState({});
	const [classroomFormSubmitted, setClassroomFormSubmitted] = useState(false);
	const [classroomSubmitError, setClassroomSubmitError] = useState("");
	const [showScheduleExam, setShowScheduleExam] = useState(false);
	const [showCreateRubric, setShowCreateRubric] = useState(false);
	const [showSendNotif, setShowSendNotif] = useState(false);
	const [examForm, setExamForm] = useState(() => buildExamFormState());
	const closeCreateClassTimeoutRef = useRef(null);

	const classroomFormErrors = validateClassroomForm(classroomForm);
	const isClassroomFormValid = Object.keys(classroomFormErrors).length === 0;

	const resetClassroomForm = () => {
		setClassroomForm(DEFAULT_CLASSROOM_FORM);
		setClassroomFormTouched({});
		setClassroomFormSubmitted(false);
		setClassroomSubmitError("");
	};

	const openCreateClassModal = () => {
		if (closeCreateClassTimeoutRef.current) {
			window.clearTimeout(closeCreateClassTimeoutRef.current);
		}
		resetClassroomForm();
		setIsCreateClassClosing(false);
		setShowCreateClass(true);
	};

	const closeCreateClassModal = ({ resetForm = true } = {}) => {
		if (!showCreateClass || isCreateClassClosing) return;

		setIsCreateClassClosing(true);
		closeCreateClassTimeoutRef.current = window.setTimeout(() => {
			setShowCreateClass(false);
			setIsCreateClassClosing(false);
			closeCreateClassTimeoutRef.current = null;
			if (resetForm) resetClassroomForm();
		}, 180);
	};

	const handleClassroomFieldChange = (field, value) => {
		setClassroomSubmitError("");
		setClassroomForm((prev) => ({ ...prev, [field]: value }));
	};

	const handleClassroomFieldBlur = (field) => {
		setClassroomFormTouched((prev) => ({ ...prev, [field]: true }));
	};

	const shouldShowClassroomFieldError = (field) =>
		Boolean(
			classroomFormErrors[field] &&
				(classroomFormTouched[field] || classroomFormSubmitted),
		);

	const handleCreateClassroomSubmit = async (event) => {
		event.preventDefault();
		setClassroomFormSubmitted(true);

		const errors = validateClassroomForm(classroomForm);
		if (Object.keys(errors).length > 0) {
			setClassroomFormTouched(
				CLASSROOM_REQUIRED_FIELDS.reduce(
					(touched, field) => ({ ...touched, [field]: true }),
					{},
				),
			);
			return;
		}

		setActionError("");
		setClassroomSubmitError("");
		setIsCreatingClassroom(true);
		try {
			const createdClassroom = await teacherApi.createClassroom({
				name: getClassroomDisplayName(classroomForm),
				board: getTrimmedClassroomValue(classroomForm, "board"),
				instrument: getTrimmedClassroomValue(classroomForm, "instrument"),
				grade: getTrimmedClassroomValue(classroomForm, "grade"),
				section: getTrimmedClassroomValue(classroomForm, "section"),
				mode: getTrimmedClassroomValue(classroomForm, "mode"),
				capacity: Number(getTrimmedClassroomValue(classroomForm, "capacity")),
				enrolled: 0,
				schedule: getTrimmedClassroomValue(classroomForm, "schedule"),
				status: "ACTIVE",
				materials: 0,
				avgAttendance: 0,
			});

			setClassrooms((prev) => [createdClassroom, ...prev]);
			closeCreateClassModal();
		} catch {
			setClassroomSubmitError(
				"Unable to create classroom right now. Please retry.",
			);
		} finally {
			setIsCreatingClassroom(false);
		}
	};

	const requestDeleteClassroom = (classroom) => {
		setClassroomDeleteToast({
			type: "confirm",
			classroom,
			title: "Delete classroom?",
			message: `${classroom.name} will be removed from your classroom list.`,
		});
	};

	const handleDeleteClassroom = async (classroom) => {
		setActionError("");
		setDeletingClassroomId(classroom.id);
		try {
			await teacherApi.deleteClassroom(classroom.id);
			setClassrooms((prev) => prev.filter((item) => item.id !== classroom.id));
			setScheduledExams((prev) =>
				prev.map((exam) =>
					exam.classId === classroom.id ? { ...exam, classId: null } : exam,
				),
			);
			if (selectedClassroom === classroom.id) {
				setSelectedClassroom(null);
			}
			setClassroomDeleteToast({
				type: "success",
				title: "Classroom deleted",
				message: `${classroom.name} has been removed.`,
			});
		} catch {
			setClassroomDeleteToast({
				type: "error",
				title: "Delete failed",
				message: "Unable to delete classroom right now. Please retry.",
			});
		} finally {
			setDeletingClassroomId("");
		}
	};

	const openScheduleExam = () => {
		setActionError("");
		setExamForm(
			buildExamFormState({
				classroom: classrooms[0] || null,
				rubricId: rubrics[0]?.id || "",
			}),
		);
		setShowScheduleExam(true);
	};

	const updateExamForm = (field, value) => {
		setExamForm((prev) => {
			const next = { ...prev, [field]: value };

			if (field === "classId") {
				const classroom = classrooms.find((item) => item.id === value) || null;
				next.className = classroom?.name || "";
				next.board = classroom?.board || "";
				next.totalStudents = classroom?.enrolled ?? 0;
				if (!prev.title || prev.title.endsWith("Theory Exam")) {
					const cycleRule = EXAM_CYCLE_RULES[prev.cycle] || EXAM_CYCLE_RULES.Monthly;
					next.title = classroom
						? `${classroom.name} ${cycleRule.label} Theory Exam`
						: prev.title;
				}
			}

			if (field === "cycle") {
				const cycleRule = EXAM_CYCLE_RULES[value] || EXAM_CYCLE_RULES.Monthly;
				next.duration = cycleRule.defaultDurationMinutes;
				next.maxMarks = cycleRule.questions;
				if (next.className) {
					next.title = `${next.className} ${cycleRule.label} Theory Exam`;
				} else {
					next.title = `${cycleRule.label} Theory Exam`;
				}
			}

			return next;
		});
	};

	const handleScheduleExamSubmit = async (event) => {
		event.preventDefault();
		setActionError("");

		try {
			const classroom =
				classrooms.find((item) => item.id === examForm.classId) || null;
			const createdExam = await teacherApi.createExam({
				...examForm,
				classId: examForm.classId || null,
				className: classroom?.name || examForm.className || null,
				board: classroom?.board || examForm.board || null,
				totalStudents: classroom?.enrolled ?? examForm.totalStudents ?? 0,
				submitted: examForm.submitted ?? 0,
			});

			setScheduledExams((prev) => [createdExam, ...prev]);
			setShowScheduleExam(false);
		} catch {
			setActionError("Unable to create exam right now. Please retry.");
		}
	};
	const handleDeleteExam = async (examId) => {
		setActionError("");
		try {
			await teacherApi.deleteExam(examId);
			setScheduledExams((prev) => prev.filter((item) => item.id !== examId));
		} catch {
			setActionError("Unable to delete exam right now. Please retry.");
		}
	};
	const handleDeleteRubric = async (rubricId) => {
		setActionError("");
		try {
			await teacherApi.deleteRubric(rubricId);
			setRubrics((prev) => prev.filter((item) => item.id !== rubricId));
		} catch {
			setActionError("Unable to delete rubric right now. Please retry.");
		}
	};
	const loadTeacherDashboard = useCallback(
		() =>
			Promise.all([
				teacherApi.getDashboard(),
				teacherApi.getClassrooms(),
				teacherApi.getExams(),
				teacherApi.getRubrics(),
			]),
		[],
	);
	const { error: dashboardError } = useFetch(loadTeacherDashboard, {
		onSuccess: ([dashboardData, classroomRows, examsRows, rubricRows]) => {
			const classroomCoordinator = Array.isArray(classroomRows)
				? classroomRows.map(getAssignedCoordinator).find(Boolean)
				: "";
			setAssignedCoordinator(
				getAssignedCoordinator(dashboardData) ||
					classroomCoordinator ||
					"Not assigned",
			);
			if (dashboardData?.trainingPrograms)
				setTrainingPrograms(dashboardData.trainingPrograms);
			if (dashboardData?.notificationLog)
				setNotificationLog(dashboardData.notificationLog);
			if (Array.isArray(classroomRows)) setClassrooms(classroomRows);
			if (Array.isArray(examsRows)) setScheduledExams(examsRows);
			if (Array.isArray(rubricRows)) setRubrics(rubricRows);
		},
	});
	useEffect(() => {
		return () => {
			if (closeCreateClassTimeoutRef.current) {
				window.clearTimeout(closeCreateClassTimeoutRef.current);
			}
		};
	}, []);

	useEffect(() => {
		if (!showCreateClass) return undefined;

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, [showCreateClass]);

	useEffect(() => {
		if (!classroomDeleteToast || classroomDeleteToast.type === "confirm") {
			return undefined;
		}

		const toastTimeout = window.setTimeout(() => {
			setClassroomDeleteToast(null);
		}, 3000);

		return () => window.clearTimeout(toastTimeout);
	}, [classroomDeleteToast]);

	useEffect(() => {
		if (activeTab !== "classrooms" && selectedClassroom !== null) {
			setSelectedClassroom(null);
		}
	}, [activeTab, selectedClassroom]);

	const navigateToSection = (nextSection) => {
		onNavigate(TAB_PAGE_BY_ID[nextSection] || PAGES.TEACHER_DASHBOARD);
	};

	const modeIcon = {
		Online: <Wifi className="w-3.5 h-3.5" />,
		Offline: <WifiOff className="w-3.5 h-3.5" />,
		Hybrid: <MonitorSmartphone className="w-3.5 h-3.5" />,
	};
	const modeColor = {
		Online: "bg-emerald-100 text-emerald-700",
		Offline: "bg-blue-100 text-blue-700",
		Hybrid: "bg-purple-100 text-purple-700",
	};
	const renderClassroomDeleteToast = () => {
		if (!classroomDeleteToast) return null;
		if (typeof document === "undefined") return null;

		const isConfirmToast = classroomDeleteToast.type === "confirm";
		const isSuccessToast = classroomDeleteToast.type === "success";
		const toastToneClass = isConfirmToast
			? "border-amber-200 bg-amber-50"
			: isSuccessToast
				? "border-emerald-200 bg-emerald-50"
				: "border-red-200 bg-red-50";
		const Icon = isConfirmToast
			? Trash2
			: isSuccessToast
				? CheckCircle2
				: AlertCircle;
		const iconToneClass = isConfirmToast
			? "text-amber-600"
			: isSuccessToast
				? "text-emerald-600"
				: "text-red-600";

		return createPortal(
			<div
				className="z-[120] w-[calc(100vw-2rem)] max-w-sm animate-modal-panel-in"
				style={{ position: "fixed", top: 16, right: 16 }}
			>
				<div
					className={`rounded-2xl border p-4 shadow-2xl backdrop-blur ${toastToneClass}`}
				>
					<div className="flex items-start gap-3">
						<div className="mt-0.5 rounded-xl bg-white/70 p-2">
							<Icon className={`h-5 w-5 ${iconToneClass}`} />
						</div>
						<div className="min-w-0 flex-1">
							<div className="flex items-start justify-between gap-3">
								<div>
									<p className="text-sm font-bold text-gray-900">
										{classroomDeleteToast.title}
									</p>
									<p className="mt-1 text-sm text-gray-600">
										{classroomDeleteToast.message}
									</p>
								</div>
								<button
									type="button"
									onClick={() => setClassroomDeleteToast(null)}
									className="rounded-lg p-1 text-gray-400 transition-colors hover:bg-white/70 hover:text-gray-600"
									aria-label="Dismiss notification"
								>
									<X className="h-4 w-4" />
								</button>
							</div>

							{isConfirmToast && (
								<div className="mt-3 flex justify-end gap-2">
									<button
										type="button"
										onClick={() => setClassroomDeleteToast(null)}
										className="rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-white/70"
									>
										Cancel
									</button>
									<button
										type="button"
										onClick={() =>
											handleDeleteClassroom(classroomDeleteToast.classroom)
										}
										disabled={
											deletingClassroomId === classroomDeleteToast.classroom.id
										}
										className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
									>
										{deletingClassroomId === classroomDeleteToast.classroom.id
											? "Deleting"
											: "Delete"}
									</button>
								</div>
							)}
						</div>
					</div>
				</div>
			</div>,
			document.body,
		);
	};
	const renderCreateClassroomModal = () => {
		if (!showCreateClass) return null;
		if (typeof document === "undefined") return null;

		return createPortal(
			<>
				<div
					className={`fixed inset-0 z-40 bg-black/50 ${
						isCreateClassClosing
							? "animate-modal-backdrop-out"
							: "animate-modal-backdrop-in"
					}`}
					onClick={() => closeCreateClassModal()}
					role="presentation"
				/>
				<div
					className="fixed inset-0 z-50 flex items-center justify-center"
					onClick={() => closeCreateClassModal()}
					role="presentation"
				>
					<div
						className={`relative mx-4 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl ${
							isCreateClassClosing
								? "animate-modal-panel-out"
								: "animate-modal-panel-in"
						}`}
						onClick={(event) => event.stopPropagation()}
						role="dialog"
						aria-modal="true"
						aria-labelledby="create-classroom-title"
					>
						<div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
							<div>
								<h3
									id="create-classroom-title"
									className="text-lg font-bold text-gray-800"
								>
									Create New Classroom
								</h3>
								<p className="mt-0.5 text-xs text-gray-500">
									Classroom name is optional. All other fields are required.
								</p>
							</div>
							<button
								type="button"
								onClick={() => closeCreateClassModal()}
								className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
								aria-label="Close create classroom modal"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleCreateClassroomSubmit} noValidate>
							<div className="px-5 py-5 sm:px-6">
								{classroomSubmitError && (
									<div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
										<AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
										<span>{classroomSubmitError}</span>
									</div>
								)}

								<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
									{CLASSROOM_FORM_FIELDS.map((field) => {
										const fieldError = shouldShowClassroomFieldError(field.name)
											? classroomFormErrors[field.name]
											: "";
										const inputClassName = `w-full rounded-xl border px-3 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-teal-500 focus:ring-2 focus:ring-teal-100 ${
											fieldError
												? "border-red-300 bg-red-50"
												: "border-gray-300 bg-white"
										}`;

										return (
											<div
												key={field.name}
												className={field.name === "schedule" ? "sm:col-span-2" : ""}
											>
												<label
													htmlFor={`classroom-${field.name}`}
													className="mb-1.5 block text-sm font-medium text-gray-700"
												>
													{field.label}
													{field.optional ? (
														<span className="ml-1 text-xs font-normal text-gray-400">
															Optional
														</span>
													) : (
														<span className="ml-1 text-red-500">*</span>
													)}
												</label>

												{field.type === "select" ? (
													<select
														id={`classroom-${field.name}`}
														required={!field.optional}
														value={classroomForm[field.name]}
														onChange={(event) =>
															handleClassroomFieldChange(
																field.name,
																event.target.value,
															)
														}
														onBlur={() => handleClassroomFieldBlur(field.name)}
														className={inputClassName}
														aria-invalid={Boolean(fieldError)}
														aria-describedby={
															fieldError
																? `classroom-${field.name}-error`
																: undefined
														}
													>
														<option value="">{field.placeholder}</option>
														{field.options?.map((option) => (
															<option key={option} value={option}>
																{option}
															</option>
														))}
													</select>
												) : (
													<input
														id={`classroom-${field.name}`}
														type={field.type}
														required={!field.optional}
														min={field.type === "number" ? "1" : undefined}
														step={field.type === "number" ? "1" : undefined}
														value={classroomForm[field.name]}
														onChange={(event) =>
															handleClassroomFieldChange(
																field.name,
																event.target.value,
															)
														}
														onBlur={() => handleClassroomFieldBlur(field.name)}
														placeholder={field.placeholder}
														className={inputClassName}
														aria-invalid={Boolean(fieldError)}
														aria-describedby={
															fieldError
																? `classroom-${field.name}-error`
																: undefined
														}
													/>
												)}

												{fieldError && (
													<p
														id={`classroom-${field.name}-error`}
														className="mt-1 text-xs font-medium text-red-600"
													>
														{fieldError}
													</p>
												)}
											</div>
										);
									})}
								</div>
							</div>

							<div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
								<button
									type="button"
									onClick={() => closeCreateClassModal()}
									className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-white"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={!isClassroomFormValid || isCreatingClassroom}
									className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
								>
									{isCreatingClassroom ? "Creating..." : "Create Classroom"}
								</button>
							</div>
						</form>
					</div>
				</div>
			</>,
			document.body,
		);
	};
	const teacherStats = [
		{
			title: "Active Classes",
			value: classrooms.length.toString(),
			change: "All running",
			changeTone: "neutral",
			icon: BookOpen,
			iconGradient: "from-teal-500 to-teal-600",
		},
		{
			title: "Total Students",
			value: classrooms
				.reduce((sum, classroom) => sum + classroom.enrolled, 0)
				.toString(),
			change: "5 new this month",
			changeTone: "positive",
			icon: Users,
			iconGradient: "from-indigo-500 to-indigo-600",
		},
		{
			title: "Upcoming Exams",
			value: scheduledExams
				.filter((exam) => exam.status === "Upcoming")
				.length.toString(),
			change: "Next: Mar 20",
			changeTone: "neutral",
			icon: Calendar,
			iconGradient: "from-amber-500 to-amber-600",
		},
		{
			title: "Avg. Performance",
			value: "88%",
			change: "+5.2%",
			changeTone: "positive",
			icon: TrendingUp,
			iconGradient: "from-emerald-500 to-emerald-600",
		},
	];
	const selectedClass = classrooms.find((c) => c.id === selectedClassroom);
	const renderOverview = () => (
		<div className="space-y-6">
			{/* Welcome */}
			<DashboardHero
				title="Welcome back, Teacher! 🎶"
				subtitle="Here's your teaching dashboard for today"
				gradientClass="from-teal-600 via-cyan-600 to-teal-700"
				aside={
					<div className="min-w-[220px] rounded-xl border border-white/20 bg-white/15 px-4 py-3 text-left backdrop-blur-sm">
						<div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/75">
							<UserCheck className="h-4 w-4" />
							Assigned Coordinator
						</div>
						<p className="mt-1 max-w-[260px] truncate text-sm font-bold text-white">
							{assignedCoordinator}
						</p>
					</div>
				}
				actions={[
					{
						id: "classrooms",
						label: "My Classrooms",
						icon: Users,
						onClick: () => navigateToSection("classrooms"),
					},
					{
						id: "exams",
						label: "Schedule Exam",
						icon: Calendar,
						onClick: () => navigateToSection("exams"),
					},
					{
						id: "reports",
						label: "View Reports",
						icon: BarChart3,
						onClick: () => onNavigate(PAGES.TEACHER_REPORTS),
					},
				]}
			/>

			{/* Stats Cards */}
			<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
				{teacherStats.map((stat) => (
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

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{/* Upcoming Classes */}
				<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
					<div className="p-5 border-b border-gray-100 flex items-center gap-2">
						<Clock className="w-5 h-5 text-teal-600" />
						<h3 className="font-bold text-gray-800">Today's Classes</h3>
					</div>
					<div className="p-4 space-y-3">
						{classrooms.map((cls) => (
							<button
								key={cls.id}
								onClick={() => {
									setSelectedClassroom(cls.id);
									navigateToSection("classrooms");
								}}
								className="w-full p-4 rounded-xl border border-gray-100 hover:border-teal-300 hover:bg-teal-50/50 transition-all text-left group"
							>
								<div className="flex items-center justify-between">
									<div className="flex items-center gap-3">
										<div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center">
											<Music className="w-5 h-5 text-teal-600" />
										</div>
										<div>
											<p className="text-sm font-semibold text-gray-800">
												{cls.name}
											</p>
											<p className="text-xs text-gray-500">{cls.schedule}</p>
										</div>
									</div>
									<div className="flex items-center gap-2">
										<span
											className={`text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1 ${modeColor[cls.mode]}`}
										>
											{modeIcon[cls.mode]} {cls.mode}
										</span>
										<ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-teal-600 group-hover:translate-x-1 transition-all" />
									</div>
								</div>
								<div className="mt-2 flex gap-4 text-xs text-gray-500">
									<span>
										{cls.enrolled}/{cls.capacity} students
									</span>
									<span>Attendance: {cls.avgAttendance}%</span>
									<span>Next: {cls.nextClass}</span>
								</div>
							</button>
						))}
					</div>
				</div>

				{/* Upcoming Exams */}
				<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
					<div className="p-5 border-b border-gray-100 flex items-center justify-between">
						<div className="flex items-center gap-2">
							<Calendar className="w-5 h-5 text-teal-600" />
							<h3 className="font-bold text-gray-800">Scheduled Exams</h3>
						</div>
						<button
							onClick={() => navigateToSection("exams")}
							className="text-xs text-teal-600 font-medium hover:text-teal-800"
						>
							View All
						</button>
					</div>
					<div className="p-4 space-y-3">
						{scheduledExams.slice(0, 4).map((exam) => (
							<div
								key={exam.id}
								className="p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors"
							>
								<div className="flex items-start justify-between">
									<div>
										<p className="text-sm font-semibold text-gray-800">
											{exam.title}
										</p>
										<div className="flex gap-3 mt-1 text-xs text-gray-500">
											<span>
												{exam.date} · {exam.time}
											</span>
											<span>{exam.duration} min</span>
										</div>
									</div>
									<span
										className={`text-xs px-2 py-0.5 rounded-full font-medium ${exam.status === "Completed" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
									>
										{exam.status}
									</span>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>

			{/* Recent Notifications Sent */}
			<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
				<div className="p-5 border-b border-gray-100 flex items-center justify-between">
					<div className="flex items-center gap-2">
						<Bell className="w-5 h-5 text-teal-600" />
						<h3 className="font-bold text-gray-800">
							Recent Notifications Sent
						</h3>
					</div>
					<button
						onClick={() => navigateToSection("notifications")}
						className="text-xs text-teal-600 font-medium hover:text-teal-800"
					>
						View All
					</button>
				</div>
				<div className="p-4 space-y-2">
					{notificationLog.slice(0, 3).map((n) => (
						<div
							key={n.id}
							className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50"
						>
							<div
								className={`w-8 h-8 rounded-lg flex items-center justify-center ${n.type === "warning" ? "bg-red-100" : n.type === "exam" ? "bg-amber-100" : "bg-teal-100"}`}
							>
								{n.type === "warning" ? (
									<AlertTriangle className="w-4 h-4 text-red-600" />
								) : n.type === "exam" ? (
									<Calendar className="w-4 h-4 text-amber-600" />
								) : (
									<Bell className="w-4 h-4 text-teal-600" />
								)}
							</div>
							<div className="flex-1 min-w-0">
								<p className="text-sm text-gray-700 truncate">{n.message}</p>
								<p className="text-xs text-gray-400">
									{n.target} · {n.sentOn}
								</p>
							</div>
							<span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
								{n.channel}
							</span>
						</div>
					))}
				</div>
			</div>
		</div>
	);
	const renderClassrooms = () => (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h2 className="text-xl font-bold text-gray-800">
					Classroom Management
				</h2>
				<button
					onClick={openCreateClassModal}
					className="px-4 py-2 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors flex items-center gap-2"
				>
					<Plus className="w-4 h-4" /> Create Classroom
				</button>
			</div>

			{/* Classroom Cards */}
			{!selectedClass ? (
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
					{classrooms.map((cls) => (
						<div
							key={cls.id}
							className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow"
						>
							<div className="p-5 bg-linear-to-r from-teal-500 to-cyan-600 text-white">
								<div className="flex items-center justify-between">
									<h3 className="font-bold">{cls.name}</h3>
									<span
										className={`text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1 ${cls.mode === "Online" ? "bg-white/20" : cls.mode === "Offline" ? "bg-white/20" : "bg-white/20"}`}
									>
										{modeIcon[cls.mode]} {cls.mode}
									</span>
								</div>
								<p className="text-teal-100 text-sm mt-1">{cls.schedule}</p>
							</div>
							<div className="p-5 space-y-3">
								<div className="grid grid-cols-3 gap-3 text-center">
									<div className="p-2 rounded-lg bg-gray-50">
										<p className="text-lg font-bold text-gray-800">
											{cls.enrolled}
										</p>
										<p className="text-[10px] text-gray-500">Students</p>
									</div>
									<div className="p-2 rounded-lg bg-gray-50">
										<p className="text-lg font-bold text-gray-800">
											{cls.avgAttendance}%
										</p>
										<p className="text-[10px] text-gray-500">Attendance</p>
									</div>
									<div className="p-2 rounded-lg bg-gray-50">
										<p className="text-lg font-bold text-gray-800">
											{cls.materials}
										</p>
										<p className="text-[10px] text-gray-500">Materials</p>
									</div>
								</div>
								<div className="flex gap-2 text-xs">
									<span className="px-2 py-1 bg-teal-50 text-teal-700 rounded-lg">
										{cls.board}
									</span>
									<span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded-lg">
										{cls.instrument}
									</span>
									<span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-lg">
										{cls.grade} {cls.section}
									</span>
								</div>
								<div className="grid grid-cols-2 gap-2">
									<button
										onClick={() => setSelectedClassroom(cls.id)}
										className="py-2.5 bg-teal-50 text-teal-700 rounded-xl text-sm font-medium hover:bg-teal-100 transition-colors flex items-center justify-center gap-2"
									>
										<Eye className="w-4 h-4" /> Details
									</button>
									<button
										onClick={() => requestDeleteClassroom(cls)}
										disabled={deletingClassroomId === cls.id}
										className="py-2.5 bg-red-50 text-red-600 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
									>
										<Trash2 className="w-4 h-4" />
										{deletingClassroomId === cls.id ? "Deleting" : "Delete"}
									</button>
								</div>
							</div>
						</div>
					))}
				</div>
			) : (
				/* Classroom Detail View */
				<div className="space-y-6">
					<button
						onClick={() => setSelectedClassroom(null)}
						className="flex items-center gap-2 text-gray-500 hover:text-gray-700 text-sm transition-colors"
					>
						<ChevronRight className="w-4 h-4 rotate-180" /> Back to All
						Classrooms
					</button>

					{/* Class Header */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-6 bg-linear-to-r from-teal-500 to-cyan-600 text-white">
							<div className="flex items-center justify-between">
								<div>
									<h2 className="text-xl font-bold">{selectedClass.name}</h2>
									<p className="text-teal-200 text-sm mt-1">
										{selectedClass.schedule} · {selectedClass.board} ·{" "}
										{selectedClass.instrument}
									</p>
								</div>
								<div className="flex gap-2">
									<span
										className={`text-xs px-3 py-1 rounded-full font-medium bg-white/20 flex items-center gap-1`}
									>
										{modeIcon[selectedClass.mode]} {selectedClass.mode}
									</span>
									<button
										onClick={() => requestDeleteClassroom(selectedClass)}
										disabled={deletingClassroomId === selectedClass.id}
										className="text-xs px-3 py-1 rounded-full font-medium bg-white/15 hover:bg-red-500/30 text-white flex items-center gap-1 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
									>
										<Trash2 className="w-3.5 h-3.5" />
										{deletingClassroomId === selectedClass.id
											? "Deleting"
											: "Delete"}
									</button>
								</div>
							</div>
						</div>
						<div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
							<div className="text-center p-3 rounded-xl bg-gray-50">
								<p className="text-2xl font-bold text-gray-800">
									{selectedClass.enrolled}/{selectedClass.capacity}
								</p>
								<p className="text-xs text-gray-500">Enrolled/Capacity</p>
							</div>
							<div className="text-center p-3 rounded-xl bg-gray-50">
								<p className="text-2xl font-bold text-gray-800">
									{selectedClass.avgAttendance}%
								</p>
								<p className="text-xs text-gray-500">Avg. Attendance</p>
							</div>
							<div className="text-center p-3 rounded-xl bg-gray-50">
								<p className="text-2xl font-bold text-gray-800">
									{selectedClass.materials}
								</p>
								<p className="text-xs text-gray-500">Materials</p>
							</div>
							<div className="text-center p-3 rounded-xl bg-gray-50">
								<p className="text-2xl font-bold text-teal-600">
									{selectedClass.nextClass}
								</p>
								<p className="text-xs text-gray-500">Next Class</p>
							</div>
						</div>
					</div>

					<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
						{/* Students */}
						<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
							<div className="p-5 border-b border-gray-100 flex items-center justify-between">
								<div className="flex items-center gap-2">
									<Users className="w-5 h-5 text-teal-600" />
									<h3 className="font-bold text-gray-800">
										Students ({selectedClass.students.length})
									</h3>
								</div>
							</div>
							<div className="overflow-x-auto">
								<table className="w-full text-sm">
									<thead>
										<tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
											<th className="px-4 py-3 text-left font-semibold">
												Student
											</th>
											<th className="px-3 py-3 text-center font-semibold">
												Attend.
											</th>
											<th className="px-3 py-3 text-center font-semibold">
												Avg Score
											</th>
											<th className="px-3 py-3 text-center font-semibold">
												Status
											</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-gray-50">
										{selectedClass.students.map((student) => (
											<tr key={student.id} className="hover:bg-gray-50">
												<td className="px-4 py-3">
													<p className="font-medium text-gray-700">
														{student.name}
													</p>
													<p className="text-xs text-gray-400">{student.id}</p>
												</td>
												<td className="px-3 py-3 text-center">
													<span
														className={`font-semibold ${student.attendance >= 85 ? "text-emerald-600" : "text-red-600"}`}
													>
														{student.attendance}%
													</span>
												</td>
												<td className="px-3 py-3 text-center">
													<span
														className={`font-semibold ${student.avgScore >= 80 ? "text-emerald-600" : student.avgScore >= 60 ? "text-amber-600" : "text-red-600"}`}
													>
														{student.avgScore}%
													</span>
												</td>
												<td className="px-3 py-3 text-center">
													<span
														className={`text-xs px-2 py-0.5 rounded-full font-medium ${student.status === "Active" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
													>
														{student.status}
													</span>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</div>

						{/* Right side: Attendance + Announcements */}
						<div className="space-y-6">
							{/* Recent Attendance */}
							<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
								<div className="p-5 border-b border-gray-100 flex items-center gap-2">
									<UserCheck className="w-5 h-5 text-teal-600" />
									<h3 className="font-bold text-gray-800">Recent Attendance</h3>
								</div>
								<div className="p-4 space-y-2">
									{selectedClass.recentAttendance.map((att) => (
										<div
											key={att.date}
											className="flex items-center justify-between p-3 rounded-xl bg-gray-50"
										>
											<span className="text-sm text-gray-600 font-medium">
												{att.date}
											</span>
											<div className="flex items-center gap-3">
												<span className="text-xs text-emerald-600 font-semibold">
													{att.present} present
												</span>
												<span className="text-xs text-red-500 font-semibold">
													{att.absent} absent
												</span>
												<div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
													<div
														className="h-full bg-emerald-500 rounded-full"
														style={{
															width: `${(att.present / att.total) * 100}%`,
														}}
													/>
												</div>
											</div>
										</div>
									))}
									<button className="w-full py-2 text-sm text-teal-600 font-medium hover:bg-teal-50 rounded-xl transition-colors">
										Mark Today's Attendance
									</button>
								</div>
							</div>

							{/* Announcements */}
							<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
								<div className="p-5 border-b border-gray-100 flex items-center justify-between">
									<div className="flex items-center gap-2">
										<Megaphone className="w-5 h-5 text-teal-600" />
										<h3 className="font-bold text-gray-800">Announcements</h3>
									</div>
									<button className="text-xs text-teal-600 font-medium hover:text-teal-800 flex items-center gap-1">
										<Plus className="w-3 h-3" /> Add
									</button>
								</div>
								<div className="p-4 space-y-2">
									{selectedClass.announcements.length === 0 ? (
										<p className="text-sm text-gray-400 text-center py-4">
											No announcements yet
										</p>
									) : (
										selectedClass.announcements.map((ann) => (
											<div
												key={ann.id}
												className="p-3 rounded-xl border border-gray-100 hover:bg-gray-50"
											>
												<p className="text-sm text-gray-700">{ann.message}</p>
												<p className="text-xs text-gray-400 mt-1">
													{ann.date} · {ann.type}
												</p>
											</div>
										))
									)}
								</div>
							</div>

							{/* Upload Material */}
							<button className="w-full py-3 bg-teal-50 text-teal-700 rounded-xl text-sm font-medium hover:bg-teal-100 transition-colors flex items-center justify-center gap-2 border border-teal-200">
								<FileText className="w-4 h-4" /> Upload Learning Material
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
	const renderExams = () => (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h2 className="text-xl font-bold text-gray-800">Exam Scheduling</h2>
				<button
					onClick={openScheduleExam}
					className="px-4 py-2 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors flex items-center gap-2"
				>
					<Plus className="w-4 h-4" /> Schedule New Exam
				</button>
			</div>

			{/* Exam List */}
			<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
				<div className="overflow-x-auto">
					<table className="w-full text-sm">
						<thead>
							<tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
								<th className="px-5 py-3 text-left font-semibold">Exam</th>
								<th className="px-3 py-3 text-center font-semibold">Type</th>
								<th className="px-3 py-3 text-center font-semibold">Cycle</th>
								<th className="px-3 py-3 text-center font-semibold">
									Date & Time
								</th>
								<th className="px-3 py-3 text-center font-semibold">
									Duration
								</th>
								<th className="px-3 py-3 text-center font-semibold">
									Max Marks
								</th>
								<th className="px-3 py-3 text-center font-semibold">Grading</th>
								<th className="px-3 py-3 text-center font-semibold">Status</th>
								<th className="px-3 py-3 text-center font-semibold">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-50">
							{scheduledExams.map((exam) => (
								<tr
									key={exam.id}
									className="hover:bg-gray-50 transition-colors"
								>
									<td className="px-5 py-4">
										<p className="font-semibold text-gray-700">{exam.title}</p>
										<p className="text-xs text-gray-400">{exam.className}</p>
									</td>
									<td className="px-3 py-4 text-center">
										<span
											className={`text-xs px-2 py-0.5 rounded-full font-medium ${exam.type === "Theory" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"}`}
										>
											{exam.type}
										</span>
									</td>
									<td className="px-3 py-4 text-center text-gray-600">
										{exam.cycle}
									</td>
									<td className="px-3 py-4 text-center text-gray-600">
										{exam.date}
										<br />
										<span className="text-xs text-gray-400">{exam.time}</span>
									</td>
									<td className="px-3 py-4 text-center text-gray-600">
										{exam.duration} min
									</td>
									<td className="px-3 py-4 text-center font-semibold text-gray-700">
										{exam.maxMarks}
									</td>
									<td className="px-3 py-4 text-center">
										<span
											className={`text-xs px-2 py-0.5 rounded-full font-medium ${exam.gradingMode === "Automatic" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
										>
											{exam.gradingMode}
										</span>
									</td>
									<td className="px-3 py-4 text-center">
										<span
											className={`text-xs px-2 py-0.5 rounded-full font-medium ${exam.status === "Completed" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
										>
											{exam.status}
										</span>
									</td>
									<td className="px-3 py-4 text-center">
										<div className="flex items-center justify-center gap-1">
											<button className="p-1.5 rounded-lg hover:bg-gray-100">
												<Eye className="w-3.5 h-3.5 text-gray-500" />
											</button>
											<button className="p-1.5 rounded-lg hover:bg-gray-100">
												<Edit3 className="w-3.5 h-3.5 text-gray-500" />
											</button>
											<button
												onClick={() => handleDeleteExam(exam.id)}
												className="p-1.5 rounded-lg hover:bg-red-50"
											>
												<Trash2 className="w-3.5 h-3.5 text-red-400" />
											</button>
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>

			{/* Schedule Exam Modal */}
			{showScheduleExam && (
				<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
					<form
						onSubmit={handleScheduleExamSubmit}
						className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-auto animate-fade-in"
					>
						<div className="p-5 border-b border-gray-100 flex items-center justify-between">
							<h3 className="font-bold text-gray-800 text-lg">
								Schedule New Exam
							</h3>
							<button
								type="button"
								onClick={() => setShowScheduleExam(false)}
								className="p-1 rounded-lg hover:bg-gray-100"
							>
								<X className="w-5 h-5 text-gray-500" />
							</button>
						</div>
						<div className="p-5 space-y-5">
							<div className="rounded-2xl border border-teal-100 bg-teal-50/70 p-4 text-sm text-teal-900">
								<div className="font-semibold mb-1">Cycle rule reference</div>
								<div>Questions: Monthly 10, Quarterly 25, Half-Yearly 50, Yearly 72</div>
								<div>Frequency: Monthly / Every 3 months / Every 6 months / Annual</div>
								<div>Conflict: {EXAM_CYCLE_PRIORITY}</div>
							</div>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Class</label>
									<select
										value={examForm.classId}
										onChange={(event) => updateExamForm("classId", event.target.value)}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									>
										<option value="">Select Class</option>
										{classrooms.map((classroom) => (
											<option key={classroom.id} value={classroom.id}>
												{classroom.name}
											</option>
										))}
									</select>
								</div>
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Board</label>
									<input
										type="text"
										value={examForm.board}
										onChange={(event) => updateExamForm("board", event.target.value)}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									/>
								</div>
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Exam Type</label>
									<select
										value={examForm.type}
										onChange={(event) => updateExamForm("type", event.target.value)}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									>
										<option value="Theory">Theory</option>
										<option value="Practical">Practical</option>
									</select>
								</div>
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Exam Cycle</label>
									<select
										value={examForm.cycle}
										onChange={(event) => updateExamForm("cycle", event.target.value)}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									>
										{Object.keys(EXAM_CYCLE_RULES).map((cycleName) => (
											<option key={cycleName} value={cycleName}>
												{EXAM_CYCLE_RULES[cycleName].label}
											</option>
										))}
									</select>
								</div>
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Date</label>
									<input
										type="date"
										value={examForm.date}
										onChange={(event) => updateExamForm("date", event.target.value)}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									/>
								</div>
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Time</label>
									<input
										type="time"
										value={examForm.time}
										onChange={(event) => updateExamForm("time", event.target.value)}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									/>
								</div>
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Duration (minutes)</label>
									<input
										type="number"
										min="1"
										value={examForm.duration}
										onChange={(event) => updateExamForm("duration", Number(event.target.value))}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									/>
								</div>
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Maximum Marks</label>
									<input
										type="number"
										min="1"
										value={examForm.maxMarks}
										onChange={(event) => updateExamForm("maxMarks", Number(event.target.value))}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									/>
								</div>
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Rubric</label>
									<select
										value={examForm.rubricId}
										onChange={(event) => updateExamForm("rubricId", event.target.value)}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									>
										<option value="">Select Rubric</option>
										{rubrics.map((rubric) => (
											<option key={rubric.id} value={rubric.id}>
												{rubric.name}
											</option>
										))}
									</select>
								</div>
								<div>
									<label className="text-sm font-medium text-gray-700 mb-1 block">Grading Mode</label>
									<select
										value={examForm.gradingMode}
										onChange={(event) => updateExamForm("gradingMode", event.target.value)}
										className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
									>
										<option value="Automatic">Automatic</option>
										<option value="Manual">Manual</option>
									</select>
								</div>
							</div>
							<div>
								<label className="text-sm font-medium text-gray-700 mb-1 block">Exam Title</label>
								<input
									type="text"
									value={examForm.title}
									onChange={(event) => updateExamForm("title", event.target.value)}
									className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
								/>
							</div>
							{actionError && (
								<p className="text-sm text-red-600">{actionError}</p>
							)}
							<div className="flex gap-3 pt-2">
								<button
									type="submit"
									className="flex-1 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 transition-colors"
								>
									Schedule Exam
								</button>
								<button
									type="button"
									onClick={() => setShowScheduleExam(false)}
									className="px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50"
								>
									Cancel
								</button>
							</div>
						</div>
					</form>
				</div>
			)}
		</div>
	);
	const renderRubrics = () => (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h2 className="text-xl font-bold text-gray-800">Rubric Builder</h2>
				<button
					onClick={() => setShowCreateRubric(true)}
					className="px-4 py-2 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors flex items-center gap-2"
				>
					<Plus className="w-4 h-4" /> Create New Rubric
				</button>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{rubrics.map((rubric) => (
					<div
						key={rubric.id}
						className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow"
					>
						<div className="p-5 border-b border-gray-100">
							<div className="flex items-start justify-between">
								<div>
									<h3 className="font-bold text-gray-800">{rubric.name}</h3>
									<div className="flex gap-2 mt-1">
										<span
											className={`text-xs px-2 py-0.5 rounded-full font-medium ${rubric.type === "Theory" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"}`}
										>
											{rubric.type}
										</span>
										<span className="text-xs text-gray-400">
											Used {rubric.usageCount} times
										</span>
									</div>
								</div>
								<div className="flex gap-1">
									<button className="p-1.5 rounded-lg hover:bg-gray-100">
										<Edit3 className="w-4 h-4 text-gray-500" />
									</button>
									<button
										onClick={() => handleDeleteRubric(rubric.id)}
										className="p-1.5 rounded-lg hover:bg-red-50"
									>
										<Trash2 className="w-4 h-4 text-red-400" />
									</button>
								</div>
							</div>
						</div>
						<div className="p-5 space-y-3">
							{rubric.criteria.map((c) => (
								<div key={c.name} className="flex items-center gap-3">
									<div className="flex-1">
										<div className="flex items-center justify-between mb-1">
											<p className="text-sm font-medium text-gray-700">
												{c.name}
											</p>
											<span className="text-sm font-bold text-teal-600">
												{c.weightage}%
											</span>
										</div>
										<p className="text-xs text-gray-400">{c.description}</p>
										<div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden mt-1">
											<div
												className="h-full bg-teal-500 rounded-full"
												style={{ width: `${c.weightage}%` }}
											/>
										</div>
									</div>
								</div>
							))}
							<div className="pt-2 border-t border-gray-100 flex justify-between text-xs text-gray-400">
								<span>Created: {rubric.createdOn}</span>
								<span>Last used: {rubric.lastUsed}</span>
							</div>
						</div>
					</div>
				))}
			</div>

			{/* Create Rubric Modal */}
			{showCreateRubric && (
				<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
					<div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-auto animate-fade-in">
						<div className="p-5 border-b border-gray-100 flex items-center justify-between">
							<h3 className="font-bold text-gray-800 text-lg">
								Create New Rubric
							</h3>
							<button
								onClick={() => setShowCreateRubric(false)}
								className="p-1 rounded-lg hover:bg-gray-100"
							>
								<X className="w-5 h-5 text-gray-500" />
							</button>
						</div>
						<div className="p-5 space-y-4">
							<div>
								<label className="text-sm font-medium text-gray-700 mb-1 block">
									Rubric Name
								</label>
								<input
									type="text"
									placeholder="e.g., Practical Performance Rubric"
									className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500"
								/>
							</div>
							<div>
								<label className="text-sm font-medium text-gray-700 mb-1 block">
									Type
								</label>
								<select className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500">
									<option value="Theory">Theory</option>
									<option value="Practical">Practical</option>
								</select>
							</div>
							<div>
								<label className="text-sm font-medium text-gray-700 mb-2 block">
									Criteria
								</label>
								<div className="space-y-3">
									{["Technique", "Theory", "Performance"].map((c, i) => (
										<div key={c} className="flex gap-2">
											<input
												type="text"
												defaultValue={c}
												className="flex-1 p-2 border border-gray-300 rounded-lg text-sm"
											/>
											<input
												type="number"
												defaultValue={i === 0 ? 30 : i === 1 ? 20 : 50}
												className="w-20 p-2 border border-gray-300 rounded-lg text-sm text-center"
												placeholder="%"
											/>
											<button className="p-2 rounded-lg hover:bg-red-50">
												<Trash2 className="w-4 h-4 text-red-400" />
											</button>
										</div>
									))}
									<button className="text-xs text-teal-600 font-medium flex items-center gap-1 hover:text-teal-800">
										<Plus className="w-3 h-3" /> Add Criteria
									</button>
								</div>
							</div>
							<div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-700 flex items-start gap-2">
								<AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
								Total weightage must equal 100%. Current: 100%
							</div>
							<div className="flex gap-3 pt-2">
								<button
									onClick={() => setShowCreateRubric(false)}
									className="flex-1 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 transition-colors"
								>
									Save Rubric Template
								</button>
								<button
									onClick={() => setShowCreateRubric(false)}
									className="px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50"
								>
									Cancel
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
	const renderNotifications = () => (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h2 className="text-xl font-bold text-gray-800">
					Notification Control
				</h2>
				<button
					onClick={() => setShowSendNotif(true)}
					className="px-4 py-2 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors flex items-center gap-2"
				>
					<Send className="w-4 h-4" /> Send Notification
				</button>
			</div>

			{/* Notification Log */}
			<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
				<div className="p-5 border-b border-gray-100 flex items-center gap-2">
					<Bell className="w-5 h-5 text-teal-600" />
					<h3 className="font-bold text-gray-800">Notification Audit Trail</h3>
				</div>
				<div className="overflow-x-auto">
					<table className="w-full text-sm">
						<thead>
							<tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
								<th className="px-5 py-3 text-left font-semibold">Target</th>
								<th className="px-3 py-3 text-left font-semibold">Message</th>
								<th className="px-3 py-3 text-center font-semibold">Type</th>
								<th className="px-3 py-3 text-center font-semibold">Channel</th>
								<th className="px-3 py-3 text-center font-semibold">Sent On</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-50">
							{notificationLog.map((n) => (
								<tr key={n.id} className="hover:bg-gray-50">
									<td className="px-5 py-3 font-medium text-gray-700">
										{n.target}
									</td>
									<td className="px-3 py-3 text-gray-600 max-w-xs truncate">
										{n.message}
									</td>
									<td className="px-3 py-3 text-center">
										<span
											className={`text-xs px-2 py-0.5 rounded-full font-medium ${n.type === "warning" ? "bg-red-100 text-red-700" : n.type === "exam" ? "bg-amber-100 text-amber-700" : n.type === "practice" ? "bg-purple-100 text-purple-700" : n.type === "material" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"}`}
										>
											{n.type}
										</span>
									</td>
									<td className="px-3 py-3 text-center text-xs text-gray-500">
										{n.channel}
									</td>
									<td className="px-3 py-3 text-center text-xs text-gray-500">
										{n.sentOn}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>

			{/* Send Notification Modal */}
			{showSendNotif && (
				<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
					<div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-fade-in">
						<div className="p-5 border-b border-gray-100 flex items-center justify-between">
							<h3 className="font-bold text-gray-800 text-lg">
								Send Notification
							</h3>
							<button
								onClick={() => setShowSendNotif(false)}
								className="p-1 rounded-lg hover:bg-gray-100"
							>
								<X className="w-5 h-5 text-gray-500" />
							</button>
						</div>
						<div className="p-5 space-y-4">
							<div>
								<label className="text-sm font-medium text-gray-700 mb-1 block">
									Target
								</label>
								<select className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500">
									<option value="">Select target</option>
									<option value="class-7b">Grade 7B (All Students)</option>
									<option value="class-8a">Grade 8A (All Students)</option>
									<option value="class-6c">Grade 6C (All Students)</option>
									<option value="specific">Specific Student</option>
								</select>
							</div>
							<div>
								<label className="text-sm font-medium text-gray-700 mb-1 block">
									Type
								</label>
								<select className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500">
									<option value="general">General</option>
									<option value="exam">Exam Alert</option>
									<option value="practice">Practice Reminder</option>
									<option value="warning">Warning</option>
									<option value="material">Material Update</option>
								</select>
							</div>
							<div>
								<label className="text-sm font-medium text-gray-700 mb-1 block">
									Channel
								</label>
								<div className="flex gap-3">
									{["In-App", "Email", "SMS"].map((ch) => (
										<label
											key={ch}
											className="flex items-center gap-2 cursor-pointer"
										>
											<input
												type="checkbox"
												defaultChecked={ch === "In-App"}
												className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
											/>
											<span className="text-sm text-gray-700">{ch}</span>
										</label>
									))}
								</div>
							</div>
							<div>
								<label className="text-sm font-medium text-gray-700 mb-1 block">
									Message
								</label>
								<textarea
									rows={3}
									placeholder="Type your notification message..."
									className="w-full p-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-teal-500 resize-none"
								/>
							</div>
							<div className="flex gap-3 pt-2">
								<button
									onClick={() => setShowSendNotif(false)}
									className="flex-1 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center justify-center gap-2"
								>
									<Send className="w-4 h-4" /> Send Notification
								</button>
								<button
									onClick={() => setShowSendNotif(false)}
									className="px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50"
								>
									Cancel
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
	const renderTraining = () => (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h2 className="text-xl font-bold text-gray-800">
					Training & Development
				</h2>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
				{[
					{
						label: "Completed",
						value: trainingPrograms.filter((t) => t.status === "Completed")
							.length,
						color: "text-emerald-600 bg-emerald-50",
					},
					{
						label: "In Progress",
						value: trainingPrograms.filter((t) => t.status === "In Progress")
							.length,
						color: "text-amber-600 bg-amber-50",
					},
					{
						label: "Enrolled",
						value: trainingPrograms.filter((t) => t.status === "Enrolled")
							.length,
						color: "text-indigo-600 bg-indigo-50",
					},
					{
						label: "Certificates",
						value: trainingPrograms.filter((t) => t.certified).length,
						color: "text-teal-600 bg-teal-50",
					},
				].map((s) => (
					<div
						key={s.label}
						className={`p-4 rounded-2xl border ${s.color.includes("emerald") ? "border-emerald-200" : s.color.includes("amber") ? "border-amber-200" : s.color.includes("indigo") ? "border-indigo-200" : "border-teal-200"} ${s.color.split(" ")[1]} text-center`}
					>
						<p className={`text-3xl font-bold ${s.color.split(" ")[0]}`}>
							{s.value}
						</p>
						<p className="text-xs text-gray-500 mt-1">{s.label}</p>
					</div>
				))}
			</div>

			{/* Training Cards */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
				{trainingPrograms.map((tp) => (
					<div
						key={tp.id}
						className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow"
					>
						<div
							className={`p-5 ${tp.status === "Completed" ? "bg-linear-to-r from-emerald-500 to-emerald-600" : tp.status === "In Progress" ? "bg-linear-to-r from-amber-500 to-orange-500" : "bg-linear-to-r from-indigo-500 to-indigo-600"} text-white`}
						>
							<div className="flex items-start justify-between">
								<div>
									<h3 className="font-bold">{tp.title}</h3>
									<p className="text-sm text-white/80 mt-0.5">{tp.provider}</p>
								</div>
								{tp.certified && (
									<span className="px-2 py-1 bg-white/20 rounded-full text-xs font-medium flex items-center gap-1">
										<Award className="w-3 h-3" /> Certified
									</span>
								)}
							</div>
						</div>
						<div className="p-5 space-y-3">
							<p className="text-sm text-gray-600">{tp.description}</p>
							<div className="flex gap-4 text-xs text-gray-500">
								<span className="flex items-center gap-1">
									<Clock className="w-3 h-3" /> {tp.duration}
								</span>
								<span className="flex items-center gap-1">
									<Calendar className="w-3 h-3" /> Starts: {tp.startDate}
								</span>
							</div>
							{/* Progress */}
							<div>
								<div className="flex justify-between items-center mb-1">
									<span className="text-xs font-medium text-gray-500">
										Progress
									</span>
									<span className="text-xs font-bold text-gray-700">
										{tp.progress}%
									</span>
								</div>
								<div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
									<div
										className={`h-full rounded-full ${tp.progress === 100 ? "bg-emerald-500" : tp.progress > 0 ? "bg-amber-500" : "bg-gray-300"}`}
										style={{ width: `${tp.progress}%` }}
									/>
								</div>
							</div>
							<div className="flex gap-2 pt-1">
								<span
									className={`text-xs px-2 py-0.5 rounded-full font-medium ${tp.status === "Completed" ? "bg-emerald-100 text-emerald-700" : tp.status === "In Progress" ? "bg-amber-100 text-amber-700" : "bg-indigo-100 text-indigo-700"}`}
								>
									{tp.status}
								</span>
								{tp.certified && (
									<button className="text-xs text-teal-600 font-medium flex items-center gap-1 hover:text-teal-800">
										<Download className="w-3 h-3" /> Download Certificate
									</button>
								)}
							</div>
						</div>
					</div>
				))}
			</div>
		</div>
	);
	return (
		<div className="max-w-7xl mx-auto space-y-6">
			{renderClassroomDeleteToast()}
			{renderCreateClassroomModal()}
			{dashboardError && (
				<div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
					Unable to load latest teacher data. Please retry.
				</div>
			)}
			{actionError && (
				<div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
					{actionError}
				</div>
			)}
			{/* Section Content */}
			<div>
				{activeTab === "overview" && renderOverview()}
				{activeTab === "classrooms" && renderClassrooms()}
				{activeTab === "exams" && renderExams()}
				{activeTab === "rubrics" && renderRubrics()}
				{activeTab === "notifications" && renderNotifications()}
				{activeTab === "training" && renderTraining()}
			</div>
		</div>
	);
};
export { TeacherDashboard };

// aman
