import { Prisma, prisma } from "../../../common/lib/prisma.js";
import { getSnapshot } from "../../../common/repositories/snapshotRepository.js";
import { ApiError } from "../../../common/utils/errors.js";

const WRITTEN_CYCLE_CONFIG = {
	monthly: {
		label: "Monthly",
		questions: 10,
		frequency: "Monthly",
		defaultDurationMinutes: 15,
		defaultPassingPercentage: 60,
	},
	quarterly: {
		label: "Quarterly",
		questions: 25,
		frequency: "Every 3 months",
		defaultDurationMinutes: 40,
		defaultPassingPercentage: 60,
	},
	halfyearly: {
		label: "Half-Yearly",
		questions: 50,
		frequency: "Every 6 months",
		defaultDurationMinutes: 75,
		defaultPassingPercentage: 60,
	},
	yearly: {
		label: "Yearly",
		questions: 72,
		frequency: "Annual",
		defaultDurationMinutes: 120,
		defaultPassingPercentage: 60,
	},
};

const WRITTEN_CYCLE_LIMITS = Object.fromEntries(
	Object.entries(WRITTEN_CYCLE_CONFIG).map(([cycleKey, config]) => [
		cycleKey,
		config.questions,
	]),
);

const WRITTEN_ATTEMPT_LIMIT = 1;

const CYCLE_ENUM_MAP = {
	monthly: "MONTHLY",
	quarterly: "QUARTERLY",
	halfyearly: "HALF_YEARLY",
	yearly: "YEARLY",
};

const CYCLE_LABEL_MAP = {
	MONTHLY: "Monthly",
	QUARTERLY: "Quarterly",
	HALF_YEARLY: "Half-Yearly",
	YEARLY: "Yearly",
};

const STAGE_LABEL_MAP = {
	stage1: "Tune Matching",
	stage2: "Sight Reading",
	stage3: "Aural Test",
};

const STAGE_PASS_THRESHOLD = {
	stage1: 75,
	stage2: 75,
	stage3: 60,
};

const STATUS_LABEL_MAP = {
	ACTIVE: "Available",
	INACTIVE: "Inactive",
	COMPLETED: "Completed",
	IN_PROGRESS: "In Progress",
	NOT_STARTED: "Not Started",
	LOCKED: "Locked",
};

const TYPE_LABEL_MAP = {
	mcq: "MCQ",
	"drag-drop": "Drag & Drop",
	descriptive: "Descriptive",
};

const DEFAULT_DRAG_DROP_TOLERANCE = 0.08;
const PRISMA_TABLE_NOT_FOUND = "P2021";

const STAFF_DRAG_DROP_TEMPLATES = [
	{
		staffImage: "/images/staff_q1.png",
		barLineImage: "/images/barline.png",
		correctDropPoint: { x: 0.55, y: 0.5 },
		tolerance: 0.08,
		dropZones: [
			{ id: "dz-1", xPercent: 35 },
			{ id: "dz-2", xPercent: 55 },
			{ id: "dz-3", xPercent: 75 },
		],
		correctDropZoneId: "dz-2",
	},
	{
		staffImage: "/images/staff_q2.png",
		barLineImage: "/images/barline.png",
		correctDropPoint: { x: 0.49, y: 0.5 },
		tolerance: 0.08,
		dropZones: [
			{ id: "dz-1", xPercent: 30 },
			{ id: "dz-2", xPercent: 49 },
			{ id: "dz-3", xPercent: 70 },
		],
		correctDropZoneId: "dz-2",
	},
	{
		staffImage: "/images/staff_q3.png",
		barLineImage: "/images/barline.png",
		correctDropPoint: { x: 0.58, y: 0.5 },
		tolerance: 0.08,
		dropZones: [
			{ id: "dz-1", xPercent: 28 },
			{ id: "dz-2", xPercent: 58 },
			{ id: "dz-3", xPercent: 80 },
		],
		correctDropZoneId: "dz-2",
	},
	{
		staffImage: "/images/staff_q4.png",
		barLineImage: "/images/barline.png",
		correctDropPoint: { x: 0.52, y: 0.5 },
		tolerance: 0.08,
		dropZones: [
			{ id: "dz-1", xPercent: 33 },
			{ id: "dz-2", xPercent: 52 },
			{ id: "dz-3", xPercent: 73 },
		],
		correctDropZoneId: "dz-2",
	},
	{
		staffImage: "/images/staff_q5.png",
		barLineImage: "/images/barline.png",
		correctDropPoint: { x: 0.54, y: 0.5 },
		tolerance: 0.08,
		dropZones: [
			{ id: "dz-1", xPercent: 36 },
			{ id: "dz-2", xPercent: 54 },
			{ id: "dz-3", xPercent: 77 },
		],
		correctDropZoneId: "dz-2",
	},
];

const EMPTY_DASHBOARD = {
	examProgress: {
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
	},
	practicalProgress: {
		stage1: {
			name: STAGE_LABEL_MAP.stage1,
			status: "Not Started",
			score: 0,
			attempts: 0,
			maxAttempts: 15,
			minAttempts: 10,
		},
		stage2: {
			name: STAGE_LABEL_MAP.stage2,
			status: "Locked",
			score: 0,
			attempts: 0,
			maxAttempts: 15,
			minAttempts: 10,
		},
		stage3: {
			name: STAGE_LABEL_MAP.stage3,
			status: "Locked",
			score: 0,
			attempts: 0,
			maxAttempts: 15,
			minAttempts: 10,
		},
	},
	performanceData: [],
	cycleComparisonData: [],
	attemptHistory: [],
	certificates: [],
	notifications: [],
};

const EMPTY_PRACTICAL_TUNES = {
	tuneMatching: {
		title: "",
		notes: [],
		tempo: 0,
		duration: "",
		difficulty: "",
		practiceAttempts: 0,
		minPracticeRequired: 10,
	},
	sightReading: {
		title: "",
		timeLimit: 120,
		notes: [],
		tempo: 0,
		accuracyThreshold: 75,
	},
	auralTest: [],
};

const isPlainObject = (value) =>
	Boolean(value) && typeof value === "object" && !Array.isArray(value);

const buildPublicPracticalTunes = (practicalTunes) => {
	const source = isPlainObject(practicalTunes) ? practicalTunes : {};
	const tuneMatching = isPlainObject(source.tuneMatching)
		? source.tuneMatching
		: {};
	const sightReading = isPlainObject(source.sightReading)
		? source.sightReading
		: {};
	const auralTest = Array.isArray(source.auralTest) ? source.auralTest : [];

	return {
		tuneMatching: {
			...EMPTY_PRACTICAL_TUNES.tuneMatching,
			...tuneMatching,
			notes: Array.isArray(tuneMatching.notes) ? tuneMatching.notes : [],
		},
		sightReading: {
			...EMPTY_PRACTICAL_TUNES.sightReading,
			...sightReading,
			notes: Array.isArray(sightReading.notes) ? sightReading.notes : [],
		},
		auralTest: auralTest.map(({ correct, ...question }) => question),
	};
};

const normalizeToken = (value) =>
	String(value || "")
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "");

const normalizeCycle = (cycle) => {
	const normalized = normalizeToken(cycle);

	if (normalized === "monthly") return "monthly";
	if (normalized === "quarterly") return "quarterly";
	if (normalized === "halfyearly") return "halfyearly";
	if (normalized === "yearly") return "yearly";

	throw new ApiError(400, "Invalid written exam cycle.");
};

const normalizeStage = (stage) => {
	const normalized = normalizeToken(stage);

	if (normalized === "stage1") return "stage1";
	if (normalized === "stage2") return "stage2";
	if (normalized === "stage3") return "stage3";

	throw new ApiError(400, "Invalid practical stage.");
};

const formatDate = (value = new Date()) =>
	new Date(value).toLocaleDateString("en-GB", {
		day: "2-digit",
		month: "short",
		year: "numeric",
	});

const formatTime = (value = new Date()) =>
	new Date(value).toLocaleTimeString("en-GB", {
		hour: "2-digit",
		minute: "2-digit",
	});

const toUiStatus = (statusCode) => STATUS_LABEL_MAP[statusCode] || statusCode;

const mapCurriculumUnit = (unit) => ({
	unit: unit.unit,
	title: unit.title,
	topics: unit.topics || [],
	status: toUiStatus(unit.status),
	progress: unit.progress,
	resources: unit.resources || [],
});

const mapInstrument = (instrument) => ({
	id: instrument.id,
	name: instrument.name,
	icon: instrument.icon,
	color: instrument.color,
});

const applyStaffDragDropTemplates = (questionList = []) => {
	if (!Array.isArray(questionList) || questionList.length === 0) {
		return [];
	}

	let dragDropIndex = 0;

	return questionList.map((question) => {
		if (question?.type !== "drag-drop") {
			return question;
		}

		const metadata = isPlainObject(question.metadata) ? question.metadata : {};
		const hasStaffConfig =
			Array.isArray(metadata.dropZones) &&
			metadata.dropZones.length > 0 &&
			typeof metadata.correctDropZoneId === "string";
		const hasCoordinateConfig =
			isPlainObject(metadata.correctDropPoint) &&
			toFiniteNumber(metadata.correctDropPoint.x) !== null;

		if (hasStaffConfig && hasCoordinateConfig) {
			return question;
		}

		const template =
			STAFF_DRAG_DROP_TEMPLATES[
				dragDropIndex % STAFF_DRAG_DROP_TEMPLATES.length
			] || null;
		dragDropIndex += 1;

		if (!template) {
			return question;
		}

		return {
			...question,
			metadata: {
				...metadata,
				staffImage: metadata.staffImage || template.staffImage,
				barLineImage: metadata.barLineImage || template.barLineImage,
				correctDropPoint:
					isPlainObject(metadata.correctDropPoint) &&
					toFiniteNumber(metadata.correctDropPoint.x) !== null
						? metadata.correctDropPoint
						: template.correctDropPoint,
				tolerance:
					toFiniteNumber(metadata.tolerance) !== null
						? metadata.tolerance
						: template.tolerance,
				dropZones:
					Array.isArray(metadata.dropZones) && metadata.dropZones.length > 0
						? metadata.dropZones
						: template.dropZones,
				correctDropZoneId:
					typeof metadata.correctDropZoneId === "string"
						? metadata.correctDropZoneId
						: template.correctDropZoneId,
			},
		};
	});
};

const getQuestionSourceId = (question) => {
	const metadata = isPlainObject(question?.metadata) ? question.metadata : {};
	return String(
		metadata.sourceQuestionId || question?.sourceQuestionId || question?.id,
	);
};

const applyDragDropQuestionConfigs = (questionList = [], configRows = []) => {
	if (!Array.isArray(questionList) || questionList.length === 0) {
		return [];
	}

	if (!Array.isArray(configRows) || configRows.length === 0) {
		return questionList;
	}

	const configMap = new Map(
		configRows
			.filter((row) => row && row.questionId)
			.map((row) => [String(row.questionId), row]),
	);

	return questionList.map((question) => {
		if (question?.type !== "drag-drop") {
			return question;
		}

		const config = configMap.get(getQuestionSourceId(question));
		if (!config) {
			return question;
		}

		const metadata = isPlainObject(question.metadata) ? question.metadata : {};
		const correctX = getNormalizedCoordinate(config.correctX);
		const correctY = getNormalizedCoordinate(config.correctY);
		const tolerance = getNormalizedTolerance(config.tolerance);
		const marks = toFiniteNumber(config.marks);

		return {
			...question,
			metadata: {
				...metadata,
				dragDropConfigId: config.id,
				answerKey:
					typeof config.answerKey === "string" && config.answerKey.trim()
						? config.answerKey.trim()
						: metadata.answerKey,
				answerLabel:
					typeof config.answerLabel === "string" && config.answerLabel.trim()
						? config.answerLabel.trim()
						: metadata.answerLabel,
				staffImage:
					typeof config.staffImage === "string" && config.staffImage.trim()
						? config.staffImage.trim()
						: metadata.staffImage,
				barLineImage:
					typeof config.answerImage === "string" && config.answerImage.trim()
						? config.answerImage.trim()
						: metadata.barLineImage,
				correctDropPoint:
					correctX !== null && correctY !== null
						? { x: correctX, y: correctY }
						: metadata.correctDropPoint,
				tolerance: tolerance !== null ? tolerance : metadata.tolerance,
				dragDropMarks:
					marks !== null && marks > 0 ? marks : metadata.dragDropMarks,
				allowOverwrite:
					typeof config.allowOverwrite === "boolean"
						? config.allowOverwrite
						: metadata.allowOverwrite,
			},
		};
	});
};

const mapQuestionForScoring = (question) => {
	const metadata = isPlainObject(question.metadata) ? question.metadata : {};

	return {
		id: String(question.id),
		type: question.type,
		question: question.question,
		options: Array.isArray(question.options) ? question.options : undefined,
		correct:
			typeof question.correct === "number" && Number.isInteger(question.correct)
				? question.correct
				: undefined,
		items: Array.isArray(question.items) ? question.items : undefined,
		correctOrder: Array.isArray(question.correctOrder)
			? question.correctOrder
			: undefined,
		section: question.section || "General",
		sampleAnswer: question.sampleAnswer || undefined,
		metadata: isPlainObject(question.metadata) ? question.metadata : undefined,
		dropZones: Array.isArray(metadata.dropZones)
			? metadata.dropZones
			: undefined,
		staffImage:
			typeof metadata.staffImage === "string"
				? metadata.staffImage
				: undefined,
		barLineImage:
			typeof metadata.barLineImage === "string"
				? metadata.barLineImage
				: undefined,
		correctDropZoneId:
			typeof metadata.correctDropZoneId === "string"
				? metadata.correctDropZoneId
				: undefined,
		correctDropPoint: isPlainObject(metadata.correctDropPoint)
			? metadata.correctDropPoint
			: undefined,
		tolerance: toFiniteNumber(metadata.tolerance),
		dragDropConfigId:
			typeof metadata.dragDropConfigId === "string"
				? metadata.dragDropConfigId
				: undefined,
		dragDropMarks: toFiniteNumber(metadata.dragDropMarks),
		answerKey:
			typeof metadata.answerKey === "string" ? metadata.answerKey : undefined,
		answerLabel:
			typeof metadata.answerLabel === "string"
				? metadata.answerLabel
				: undefined,
		allowOverwrite:
			typeof metadata.allowOverwrite === "boolean"
				? metadata.allowOverwrite
				: undefined,
	};
};

const mapQuestionForStudent = (question) => {
	const metadata = isPlainObject(question.metadata) ? question.metadata : {};

	return {
		id: String(question.id),
		type: question.type,
		question: question.question,
		options: Array.isArray(question.options) ? question.options : undefined,
		items: Array.isArray(question.items) ? question.items : undefined,
		section: question.section || "General",
		dropZones: Array.isArray(metadata.dropZones)
			? metadata.dropZones
			: undefined,
		staffImage:
			typeof metadata.staffImage === "string"
				? metadata.staffImage
				: undefined,
		barLineImage:
			typeof metadata.barLineImage === "string"
				? metadata.barLineImage
				: undefined,
	};
};

const areArraysEqual = (left, right) =>
	Array.isArray(left) &&
	Array.isArray(right) &&
	left.length === right.length &&
	left.every((value, index) => value === right[index]);

const getNormalizedCoordinate = (value) => {
	const numeric = toFiniteNumber(value);
	if (numeric === null) return null;

	if (numeric >= 0 && numeric <= 1) {
		return numeric;
	}

	if (numeric >= 0 && numeric <= 100) {
		return numeric / 100;
	}

	return null;
};

const getNormalizedTolerance = (value) => {
	const numeric = toFiniteNumber(value);
	if (numeric === null || numeric <= 0) return null;

	if (numeric <= 1) {
		return numeric;
	}

	if (numeric <= 100) {
		return numeric / 100;
	}

	return null;
};

const getAnswerDropPoint = (answer) => {
	if (isPlainObject(answer)) {
		const x = getNormalizedCoordinate(
			answer.droppedX ?? answer.normalizedX ?? answer.x ?? answer.xPercent,
		);
		const y = getNormalizedCoordinate(
			answer.droppedY ?? answer.normalizedY ?? answer.y,
		);

		if (x === null) {
			return null;
		}

		return {
			x,
			y: y === null ? 0.5 : y,
		};
	}

	const scalarX = getNormalizedCoordinate(answer);
	if (scalarX === null) {
		return null;
	}

	return {
		x: scalarX,
		y: 0.5,
	};
};

const getCorrectDropPoint = (question) => {
	if (isPlainObject(question?.correctDropPoint)) {
		const x = getNormalizedCoordinate(question.correctDropPoint.x);
		const y = getNormalizedCoordinate(question.correctDropPoint.y);
		if (x !== null && y !== null) {
			return { x, y };
		}
	}

	if (
		typeof question?.correctX !== "undefined" ||
		typeof question?.correctY !== "undefined"
	) {
		const x = getNormalizedCoordinate(question.correctX);
		const y = getNormalizedCoordinate(question.correctY);
		if (x !== null && y !== null) {
			return { x, y };
		}
	}

	if (!Array.isArray(question?.dropZones) || !question?.correctDropZoneId) {
		return null;
	}

	const zone = question.dropZones.find(
		(entry) => String(entry?.id) === String(question.correctDropZoneId),
	);

	if (!zone) {
		return null;
	}

	const x = getNormalizedCoordinate(zone.xPercent);
	const y = getNormalizedCoordinate(zone.yPercent);

	if (x === null) {
		return null;
	}

	return {
		x,
		y: y === null ? 0.5 : y,
	};
};

const getDragDropTolerance = (question) => {
	const candidates = [
		question?.tolerance,
		question?.dragTolerance,
		question?.dropTolerance,
		question?.metadata?.tolerance,
	];

	for (const candidate of candidates) {
		const parsed = getNormalizedTolerance(candidate);
		if (parsed !== null) {
			return parsed;
		}
	}

	return DEFAULT_DRAG_DROP_TOLERANCE;
};

const evaluateDragDropAnswer = (question, answer) => {
	const answerPoint = getAnswerDropPoint(answer);
	const correctPoint = getCorrectDropPoint(question);

	if (!answerPoint || !correctPoint) {
		return null;
	}

	const tolerance = getDragDropTolerance(question);
	const distance = Math.hypot(
		answerPoint.x - correctPoint.x,
		answerPoint.y - correctPoint.y,
	);

	return {
		answerPoint,
		correctPoint,
		tolerance,
		distance,
		isCorrect: distance <= tolerance,
	};
};

const buildDragDropAttemptRow = (question, answer, evaluation = null) => {
	const answerPoint = getAnswerDropPoint(answer);
	if (!answerPoint) {
		return null;
	}

	const resolvedEvaluation =
		evaluation || evaluateDragDropAnswer(question, answer);
	const correctPoint =
		resolvedEvaluation?.correctPoint || getCorrectDropPoint(question);
	const tolerance =
		resolvedEvaluation?.tolerance ?? getDragDropTolerance(question);
	const distance =
		typeof resolvedEvaluation?.distance === "number"
			? resolvedEvaluation.distance
			: correctPoint
				? Math.hypot(
						answerPoint.x - correctPoint.x,
						answerPoint.y - correctPoint.y,
					)
				: null;

	const dragDropMarks = toFiniteNumber(question?.dragDropMarks);
	const marks = dragDropMarks !== null && dragDropMarks > 0 ? dragDropMarks : 1;
	const isCorrect = Boolean(resolvedEvaluation?.isCorrect);

	return {
		configId:
			typeof question?.dragDropConfigId === "string"
				? question.dragDropConfigId
				: null,
		questionId: String(question.id),
		answerKey:
			typeof question?.answerKey === "string" ? question.answerKey : "barline",
		droppedX: Number(answerPoint.x.toFixed(4)),
		droppedY: Number(answerPoint.y.toFixed(4)),
		correctX: correctPoint ? Number(correctPoint.x.toFixed(4)) : null,
		correctY: correctPoint ? Number(correctPoint.y.toFixed(4)) : null,
		tolerance:
			typeof tolerance === "number" ? Number(tolerance.toFixed(4)) : null,
		distance:
			typeof distance === "number" ? Number(distance.toFixed(6)) : null,
		isCorrect,
		marksAwarded: isCorrect ? marks : 0,
		metadata: {
			mode: "coordinate-proximity",
			answerLabel:
				typeof question?.answerLabel === "string"
					? question.answerLabel
					: null,
			allowOverwrite:
				typeof question?.allowOverwrite === "boolean"
					? question.allowOverwrite
					: true,
			rawAnswer: answer ?? null,
		},
	};
};

const serializeWrittenAnswer = (question, answer) => {
	const base = {
		answerKind: question?.type || null,
		answerText: null,
		answerItems: [],
		answerX: null,
		answerY: null,
	};

	if (Array.isArray(answer)) {
		return {
			...base,
			answerKind: question?.type === "drag-drop" ? "drag-drop" : base.answerKind,
			answerItems: answer.map((item) => String(item)),
		};
	}

	if (isPlainObject(answer)) {
		const answerPoint = getAnswerDropPoint(answer);
		return {
			...base,
			answerKind: question?.type === "drag-drop" ? "drag-drop" : "object",
			answerText:
				typeof answer.answerText === "string"
					? answer.answerText
					: typeof answer.answerLabel === "string"
						? answer.answerLabel
						: typeof answer.answerKey === "string"
							? answer.answerKey
							: null,
			answerX: answerPoint ? Number(answerPoint.x.toFixed(4)) : null,
			answerY: answerPoint ? Number(answerPoint.y.toFixed(4)) : null,
		};
	}

	if (typeof answer === "number") {
		return {
			...base,
			answerText: String(answer),
		};
	}

	if (typeof answer === "string") {
		return {
			...base,
			answerText: answer,
		};
	}

	return base;
};

const isWrittenAnswerCorrect = (question, answer) => {
	if (!question) return false;

	if (question.type === "mcq") {
		return Number(answer) === Number(question.correct);
	}

	if (question.type === "drag-drop") {
		const evaluation = evaluateDragDropAnswer(question, answer);

		if (evaluation) {
			return evaluation.isCorrect;
		}

		if (question.correctDropZoneId !== undefined) {
			return String(answer || "") === String(question.correctDropZoneId);
		}
		return areArraysEqual(answer, question.correctOrder);
	}

	if (question.type === "descriptive") {
		return typeof answer === "string" && answer.trim().length >= 20;
	}

	return false;
};

const isWrittenAnswerProvided = (answer) => {
	if (Array.isArray(answer)) {
		return answer.length > 0;
	}

	if (typeof answer === "number") {
		return true;
	}

	if (typeof answer === "string") {
		return answer.trim().length > 0;
	}

	if (isPlainObject(answer)) {
		return getAnswerDropPoint(answer) !== null;
	}

	return false;
};

const toFiniteNumber = (value) => {
	if (typeof value === "number" && Number.isFinite(value)) {
		return value;
	}

	if (typeof value === "string") {
		const normalized = value.trim().replace(/%$/, "");
		if (!normalized) return null;
		const parsed = Number(normalized);
		return Number.isFinite(parsed) ? parsed : null;
	}

	return null;
};

const parsePositiveInteger = (value) => {
	const numeric = toFiniteNumber(value);
	if (numeric === null) return null;
	if (numeric <= 0) return null;
	return Math.round(numeric);
};

const clampPercentage = (value) =>
	Math.max(1, Math.min(100, Math.round(value)));

const parsePassingPercentage = (value, questionLimit) => {
	const numeric = toFiniteNumber(value);
	if (numeric === null || numeric <= 0) {
		return null;
	}

	if (numeric <= 1) {
		return clampPercentage(numeric * 100);
	}

	if (numeric <= questionLimit) {
		return clampPercentage((numeric / questionLimit) * 100);
	}

	if (numeric <= 100) {
		return clampPercentage(numeric);
	}

	return null;
};

const getQuestionBoard = (question) => {
	const metadata = isPlainObject(question.metadata) ? question.metadata : {};
	return typeof metadata.board === "string" && metadata.board.trim()
		? metadata.board.trim()
		: null;
};

const questionMatchesBoard = (question, board) => {
	const questionBoard = getQuestionBoard(question);
	if (!questionBoard || !board) {
		return false;
	}

	return normalizeToken(questionBoard) === normalizeToken(board);
};

const questionSupportsCycle = (question, normalizedCycle) => {
	const metadata = isPlainObject(question.metadata) ? question.metadata : {};

	if (typeof metadata.cycle === "string") {
		try {
			return normalizeCycle(metadata.cycle) === normalizedCycle;
		} catch {
			return normalizeToken(metadata.cycle) === normalizedCycle;
		}
	}

	if (Array.isArray(metadata.cycles) && metadata.cycles.length > 0) {
		return metadata.cycles.some((entry) => {
			if (typeof entry !== "string") return false;
			try {
				return normalizeCycle(entry) === normalizedCycle;
			} catch {
				return normalizeToken(entry) === normalizedCycle;
			}
		});
	}

	return true;
};

const buildQuestionSeed = ({ cycle, classToken, board, examDate }) =>
	[cycle, classToken, board || "all-boards", examDate || "no-date"].join("::");

const hashString = (value) => {
	let hash = 2166136261;
	for (let index = 0; index < value.length; index += 1) {
		hash ^= value.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
};

const selectQuestionsDeterministically = (questionBank, questionLimit, seed) => {
	if (!Array.isArray(questionBank) || questionBank.length === 0) {
		return [];
	}

	const orderedQuestions = questionBank
		.map((question) => ({
			question,
			rank: hashString(`${seed}:${question.id}`),
		}))
		.sort((left, right) => {
			if (left.rank === right.rank) {
				return String(left.question.id).localeCompare(String(right.question.id));
			}
			return left.rank - right.rank;
		})
		.map((entry) => entry.question);

	const selectedQuestions = orderedQuestions.slice(0, questionLimit);

	if (selectedQuestions.length >= questionLimit) {
		return selectedQuestions;
	}

	for (let index = selectedQuestions.length; index < questionLimit; index += 1) {
		const sourceQuestion = orderedQuestions[index % orderedQuestions.length];
		const sourceMetadata = isPlainObject(sourceQuestion.metadata)
			? sourceQuestion.metadata
			: {};
		const sourceId = getQuestionSourceId(sourceQuestion);
		const copyNumber = Math.floor(index / orderedQuestions.length) + 1;

		selectedQuestions.push({
			...sourceQuestion,
			id: `${sourceId}__copy_${copyNumber}__slot_${index + 1}`,
			metadata: {
				...sourceMetadata,
				sourceQuestionId: sourceId,
				virtualQuestionCopy: copyNumber,
			},
		});
	}

	return selectedQuestions;
};

const mapAttempt = (attempt) => ({
	id: attempt.id,
	exam: attempt.examName,
	cycle:
		String(attempt.examName || "")
			.toLowerCase()
			.includes("practical") ||
		String(attempt.examName || "")
			.toLowerCase()
			.includes("tune") ||
		String(attempt.examName || "")
			.toLowerCase()
			.includes("sight") ||
		String(attempt.examName || "")
			.toLowerCase()
			.includes("aural")
			? "Practical"
			: CYCLE_LABEL_MAP[attempt.cycle] || "Monthly",
	date: attempt.date,
	time: attempt.time,
	score: attempt.score,
	percentage: attempt.percentage,
	status:
		String(attempt.statusLabel || "").toLowerCase() === "pass"
			? "Pass"
			: "Fail",
});

const buildPracticalProgress = (rows, fallback) => {
	const base = isPlainObject(fallback)
		? {
				...EMPTY_DASHBOARD.practicalProgress,
				...fallback,
			}
		: { ...EMPTY_DASHBOARD.practicalProgress };

	if (!Array.isArray(rows) || rows.length === 0) {
		return base;
	}

	const next = { ...base };

	for (const row of rows) {
		const key = normalizeToken(row.stage);
		if (!["stage1", "stage2", "stage3"].includes(key)) continue;

		const fallbackStage = base[key] || {};

		next[key] = {
			name: row.name || fallbackStage.name || STAGE_LABEL_MAP[key],
			status: toUiStatus(row.status) || fallbackStage.status || "Not Started",
			score: row.score ?? fallbackStage.score ?? 0,
			attempts: row.attempts ?? fallbackStage.attempts ?? 0,
			maxAttempts: row.maxAttempts ?? fallbackStage.maxAttempts ?? 15,
			minAttempts: row.minAttempts ?? fallbackStage.minAttempts ?? 10,
		};
	}

	return next;
};

const computeSightReadingScore = (recordedNotes, targetNotes) => {
	if (!Array.isArray(targetNotes) || targetNotes.length === 0) return 0;

	const matchedCount = recordedNotes.reduce((count, note, index) => {
		if (note === targetNotes[index]) {
			return count + 1;
		}

		return count;
	}, 0);

	const accuracyScore = (matchedCount / targetNotes.length) * 80;
	const completionBonus =
		Math.min(1, recordedNotes.length / targetNotes.length) * 20;

	return Math.round(accuracyScore + completionBonus);
};

const emptySectionScores = () => ({
	General: { correct: 0, total: 0 },
});

const emptyTypeScores = () => ({
	mcq: { label: TYPE_LABEL_MAP.mcq, correct: 0, total: 0 },
	"drag-drop": {
		label: TYPE_LABEL_MAP["drag-drop"],
		correct: 0,
		total: 0,
	},
	descriptive: {
		label: TYPE_LABEL_MAP.descriptive,
		correct: 0,
		total: 0,
	},
});

const resolveDurationMinutes = ({
	cycle,
	scheduledExam,
	writtenConfig,
	fallbackMinutes,
}) => {
	const configuredByCycle = isPlainObject(writtenConfig?.timeLimitMinutesByCycle)
		? writtenConfig.timeLimitMinutesByCycle
		: {};

	const candidates = [
		scheduledExam?.metadata?.timeLimitMinutes,
		scheduledExam?.duration,
		configuredByCycle[cycle],
		fallbackMinutes,
	];

	for (const candidate of candidates) {
		const parsed = parsePositiveInteger(candidate);
		if (parsed !== null) {
			return parsed;
		}
	}

	return fallbackMinutes;
};

const findLatestWrittenExam = async ({ cycleCode, classroomId, className, board }) => {
	const filters = [
		Prisma.sql`"type" = 'THEORY'`,
		Prisma.sql`"cycle" = ${cycleCode}::"ExamCycle"`,
	];

	if (classroomId) {
		filters.push(Prisma.sql`"classroomId" = ${classroomId}`);
	} else if (className) {
		filters.push(Prisma.sql`"className" ILIKE ${`%${className}%`}`);
	}

	if (board) {
		filters.push(Prisma.sql`("board" ILIKE ${board} OR "board" IS NULL)`);
	}

	const rows = await prisma.$queryRaw`
		SELECT
			"id",
			"title",
			"classroomId",
			"className",
			"board",
			"type",
			"cycle",
			"date",
			"time",
			"duration",
			"maxMarks",
			"rubricId",
			"gradingMode",
			"status",
			"totalStudents",
			"submitted",
			"metadata",
			"createdAt",
			"updatedAt"
		FROM "Exam"
		WHERE ${Prisma.join(filters, " AND ")}
		ORDER BY "createdAt" DESC, "id" DESC
		LIMIT 1;
	`;

	return rows[0] || null;
};

const countWrittenAttempts = async (studentId, cycleCode) => {
	const rows = await prisma.$queryRaw`
		SELECT COUNT(*)::int AS count
		FROM "ExamAttempt"
		WHERE "userId" = ${studentId}
			AND "cycle" = ${cycleCode}::"ExamCycle"
			AND LOWER("examName") LIKE ${"%theory%"};
	`;

	return Number(rows[0]?.count || 0);
};

const resolvePassingThreshold = ({
	cycle,
	questionLimit,
	scheduledExam,
	writtenConfig,
	fallbackPercent,
}) => {
	const passingPercentByCycle = isPlainObject(
		writtenConfig?.passingPercentageByCycle,
	)
		? writtenConfig.passingPercentageByCycle
		: {};
	const passingMarksByCycle = isPlainObject(writtenConfig?.passingMarksByCycle)
		? writtenConfig.passingMarksByCycle
		: {};

	const candidates = [
		scheduledExam?.metadata?.passingPercentage,
		scheduledExam?.metadata?.passingMarks,
		passingPercentByCycle[cycle],
		passingMarksByCycle[cycle],
		fallbackPercent,
	];

	for (const candidate of candidates) {
		const parsed = parsePassingPercentage(candidate, questionLimit);
		if (parsed !== null) {
			return parsed;
		}
	}

	return fallbackPercent;
};

export class StudentService {
	async getPracticalContent(studentId) {
		const [practicalSnapshot, practicalRows] = await Promise.all([
			getSnapshot("practical_content"),
			prisma.practicalStageProgress.findMany({ where: { userId: studentId } }),
		]);
		const fallbackProgress = isPlainObject(practicalSnapshot?.practicalProgress)
			? practicalSnapshot.practicalProgress
			: {};

		return {
			practicalTunes: buildPublicPracticalTunes(
				practicalSnapshot?.practicalTunes || EMPTY_PRACTICAL_TUNES,
			),
			practicalProgress: buildPracticalProgress(practicalRows, fallbackProgress),
		};
	}

	async getStudentDashboard(studentId) {
		const [
			examAttempts,
			practicalAttempts,
			practicalRows,
			certRows,
			notifications,
			dashboardSnapshot,
		] = await Promise.all([
			prisma.examAttempt.findMany({
				where: { userId: studentId },
				orderBy: { createdAt: "desc" },
			}),
			prisma.practicalAttempt.findMany({
				where: { userId: studentId },
				orderBy: { createdAt: "desc" },
			}),
			prisma.practicalStageProgress.findMany({ where: { userId: studentId } }),
			prisma.certificate.findMany({
				where: { userId: studentId },
				orderBy: { createdAt: "desc" },
			}),
			prisma.notification.findMany({
				where: { targetUserId: studentId },
				orderBy: { createdAt: "desc" },
				take: 10,
			}),
			getSnapshot("student_dashboard"),
		]);

		const snapshot = isPlainObject(dashboardSnapshot) ? dashboardSnapshot : {};
		const base = {
			...EMPTY_DASHBOARD,
			examProgress: {
				...EMPTY_DASHBOARD.examProgress,
				...(isPlainObject(snapshot.examProgress) ? snapshot.examProgress : {}),
			},
			practicalProgress: {
				...EMPTY_DASHBOARD.practicalProgress,
				...(isPlainObject(snapshot.practicalProgress)
					? snapshot.practicalProgress
					: {}),
			},
			performanceData: Array.isArray(snapshot.performanceData)
				? snapshot.performanceData
				: [],
			cycleComparisonData: Array.isArray(snapshot.cycleComparisonData)
				? snapshot.cycleComparisonData
				: [],
			attemptHistory: Array.isArray(snapshot.attemptHistory)
				? snapshot.attemptHistory
				: [],
			certificates: Array.isArray(snapshot.certificates)
				? snapshot.certificates
				: [],
			notifications: Array.isArray(snapshot.notifications)
				? snapshot.notifications
				: [],
		};

		// Build exam progress from real attempt data
		const examProgressMap = new Map();
		for (const attempt of examAttempts) {
			const cycleKey = String(attempt.cycle || "MONTHLY").toLowerCase();
			if (!examProgressMap.has(cycleKey)) {
				examProgressMap.set(cycleKey, {
					attempts: 0,
					bestScore: 0,
					latestScore: 0,
					lastAttemptDate: "-",
					passed: false,
				});
			}
			const progress = examProgressMap.get(cycleKey);
			progress.attempts += 1;
			const percentage = attempt.percentage || 0;
			if (percentage > progress.bestScore) progress.bestScore = percentage;
			if (examAttempts.indexOf(attempt) === 0) {
				// Most recent attempt
				progress.latestScore = percentage;
				progress.lastAttemptDate = formatDate(attempt.createdAt);
				progress.passed = percentage >= 60;
			}
		}

		// Merge exam progress with base
		for (const [cycleKey, cycleProgress] of examProgressMap.entries()) {
			if (cycleKey === "monthly" && base.examProgress.monthly) {
				base.examProgress.monthly = {
					...base.examProgress.monthly,
					...cycleProgress,
					status: cycleProgress.attempts > 0 ? "Completed" : "Not Started",
				};
			} else if (cycleKey === "quarterly" && base.examProgress.quarterly) {
				base.examProgress.quarterly = {
					...base.examProgress.quarterly,
					...cycleProgress,
					status: cycleProgress.attempts > 0 ? "Completed" : "Not Started",
				};
			} else if (cycleKey === "half_yearly" && base.examProgress.halfYearly) {
				base.examProgress.halfYearly = {
					...base.examProgress.halfYearly,
					...cycleProgress,
					status: cycleProgress.attempts > 0 ? "Completed" : "Not Started",
				};
			} else if (cycleKey === "yearly" && base.examProgress.yearly) {
				base.examProgress.yearly = {
					...base.examProgress.yearly,
					...cycleProgress,
					status: cycleProgress.attempts > 0 ? "Completed" : "Not Started",
				};
			}
		}

		// Build attempt history from database
		const attemptHistory =
			examAttempts.length > 0 || practicalAttempts.length > 0
				? [
						...examAttempts.map((attempt) => ({
							...mapAttempt(attempt),
							_sortAt: attempt.createdAt,
						})),
						...practicalAttempts.map((attempt) => ({
							id: attempt.id,
							exam: attempt.stage,
							cycle: "Practical",
							date: formatDate(attempt.createdAt),
							time: formatTime(attempt.createdAt),
							score: `${attempt.score}%`,
							percentage: attempt.score,
							status: attempt.passed ? "Pass" : "Fail",
							_sortAt: attempt.createdAt,
						})),
					]
						.sort((left, right) => {
							const leftTime =
								left._sortAt instanceof Date ? left._sortAt.getTime() : 0;
							const rightTime =
								right._sortAt instanceof Date ? right._sortAt.getTime() : 0;
							return rightTime - leftTime;
						})
						.map(({ _sortAt, ...attempt }) => attempt)
				: base.attemptHistory;

		const certificates =
			certRows.length > 0
				? certRows.map((certificate) => ({
						id: certificate.id,
						quarter: certificate.quarter,
						level: certificate.level,
						instrument: certificate.instrument,
						date: certificate.date,
						status: certificate.status,
					}))
				: base.certificates;

		const practicalProgress = buildPracticalProgress(
			practicalRows,
			base.practicalProgress,
		);

		const notificationsList =
			notifications.length > 0
				? notifications.map((notif) => ({
						id: notif.id,
						type: notif.type,
						message: notif.message,
						time: notif.time || formatTime(notif.createdAt),
						read: notif.read,
					}))
				: base.notifications;

		return {
			...base,
			examProgress: base.examProgress,
			practicalProgress,
			performanceData: base.performanceData,
			cycleComparisonData: base.cycleComparisonData,
			attemptHistory,
			certificates,
			notifications: notificationsList,
		};
	}

	async getStudentProfile(studentId) {
		const [user, certRows, profileSnapshot, curriculumRows, instrumentRows] =
			await Promise.all([
			prisma.user.findUnique({
				where: { id: studentId },
				include: {
					campus: {
						select: {
							name: true,
						},
					},
				},
			}),
			prisma.certificate.findMany({
				where: { userId: studentId },
				orderBy: { createdAt: "desc" },
			}),
			getSnapshot("student_profile"),
			prisma.curriculum.findMany({ orderBy: { createdAt: "asc" } }),
			prisma.instrument.findMany({ orderBy: { createdAt: "asc" } }),
		]);

		if (!user) {
			throw new ApiError(404, "Student profile not found.");
		}

		const metadata = isPlainObject(user.metadata) ? user.metadata : {};
		const snapshot = isPlainObject(profileSnapshot) ? profileSnapshot : {};
		const certificates = certRows.map((cert) => ({
			id: cert.id,
			quarter: cert.quarter,
			level: cert.level,
			instrument: cert.instrument,
			date: cert.date,
			status: cert.status,
		}));

		return {
			studentData: {
				id: user.externalId || user.id,
				name: user.displayName,
				email: user.email,
				campus: user.campus?.name || metadata.campus || "",
				class: metadata.class || "",
				section: metadata.section || "",
				board: metadata.board || "",
				semester: metadata.semester || "",
				instrument: metadata.instrument || "",
				enrollmentDate: metadata.enrollmentDate || "",
				parentName: metadata.parentName || "",
				phone: metadata.phone || "",
				parentEmail: metadata.parentEmail || "",
				dob: metadata.dob || "",
			},
			pastPerformance: Array.isArray(snapshot.pastPerformance)
				? snapshot.pastPerformance
				: [],
			curriculum:
				curriculumRows.length > 0
					? curriculumRows.map(mapCurriculumUnit)
					: Array.isArray(snapshot.curriculum)
						? snapshot.curriculum
						: [],
			instruments:
				instrumentRows.length > 0
					? instrumentRows.map(mapInstrument)
					: Array.isArray(snapshot.instruments)
						? snapshot.instruments
						: [],
			certificates: certificates.length > 0
				? certificates
				: Array.isArray(snapshot.certificates)
					? snapshot.certificates
					: [],
		};
	}

	async updateStudentProfile(studentId, updates) {
		const currentUser = await prisma.user.findUnique({
			where: { id: studentId },
			select: {
				id: true,
				metadata: true,
			},
		});

		if (!currentUser) {
			throw new ApiError(404, "Student profile not found.");
		}

		const currentMetadata = isPlainObject(currentUser.metadata)
			? currentUser.metadata
			: {};
		const updateData = {};

		if (updates.name) {
			updateData.displayName = updates.name;
		}

		if (updates.email) {
			updateData.email = String(updates.email).trim().toLowerCase();
		}

		const metadataPatch = {};
		if (updates.instrument) {
			metadataPatch.instrument = updates.instrument;
		}

		if (Object.keys(metadataPatch).length > 0) {
			updateData.metadata = {
				...currentMetadata,
				...metadataPatch,
			};
		}

		if (Object.keys(updateData).length === 0) {
			throw new ApiError(400, "No profile fields provided to update.");
		}

		await prisma.user.update({
			where: { id: studentId },
			data: updateData,
		});

		return this.getStudentProfile(studentId);
	}

	async getDragDropQuestionConfigs(questionList = []) {
		const dragDropQuestionIds = Array.from(
			new Set(
				questionList
					.filter((question) => question?.type === "drag-drop")
					.map(getQuestionSourceId),
			),
		);

		if (dragDropQuestionIds.length === 0) {
			return [];
		}

		if (typeof prisma.dragDropQuestion?.findMany !== "function") {
			return [];
		}

		try {
			return await prisma.dragDropQuestion.findMany({
				where: {
					questionId: {
						in: dragDropQuestionIds,
					},
				},
			});
		} catch (error) {
			if (error?.code === PRISMA_TABLE_NOT_FOUND) {
				return [];
			}

			throw error;
		}
	}

	async buildWrittenExamContext(studentId, normalizedCycle) {
		const cycleCode = CYCLE_ENUM_MAP[normalizedCycle];
		const student = await prisma.user.findUnique({
			where: { id: studentId },
			select: {
				id: true,
				metadata: true,
				enrollments: {
					where: { status: "ACTIVE" },
					orderBy: { createdAt: "asc" },
					take: 1,
					select: {
						classroom: {
							select: {
								id: true,
								name: true,
								board: true,
								grade: true,
								section: true,
							},
						},
					},
				},
			},
		});

		if (!student) {
			throw new ApiError(404, "Student not found.");
		}

		const metadata = isPlainObject(student.metadata) ? student.metadata : {};
		const classroom = student.enrollments?.[0]?.classroom || null;
		const studentClassLabel = [metadata.class, metadata.section]
			.filter(Boolean)
			.join(" ")
			.trim();
		const classToken = classroom?.id || studentClassLabel || student.id;
		const board = classroom?.board || metadata.board || null;

		const scheduledExam = await findLatestWrittenExam({
			cycleCode,
			classroomId: classroom?.id || null,
			className: studentClassLabel || null,
			board,
		});

		return {
			student,
			cycleCode,
			classToken,
			board: scheduledExam?.board || board || null,
			scheduledExam,
		};
	}

	async resolveWrittenExamBundle(studentId, normalizedCycle) {
		const cycleSettings = WRITTEN_CYCLE_CONFIG[normalizedCycle];
		const questionLimit = WRITTEN_CYCLE_LIMITS[normalizedCycle];
		const context = await this.buildWrittenExamContext(studentId, normalizedCycle);

		const [snapshotQuestions, questionRows, writtenConfig] = await Promise.all([
			getSnapshot("written_monthly_questions"),
			prisma.question.findMany({ orderBy: { createdAt: "asc" } }),
			getSnapshot("written_exam_config"),
		]);

		const fromSnapshot = Array.isArray(snapshotQuestions?.monthlyQuestions)
			? snapshotQuestions.monthlyQuestions.map(mapQuestionForScoring)
			: [];
		const fromDatabase = questionRows.map(mapQuestionForScoring);
		let questionBank = fromDatabase.length > 0 ? fromDatabase : fromSnapshot;

		const cycleScoped = questionBank.filter((question) =>
			questionSupportsCycle(question, normalizedCycle),
		);
		if (cycleScoped.length > 0) {
			questionBank = cycleScoped;
		}

		if (context.board) {
			const boardSpecific = questionBank.filter((question) =>
				questionMatchesBoard(question, context.board),
			);
			if (boardSpecific.length > 0) {
				const boardAgnostic = questionBank.filter(
					(question) => !getQuestionBoard(question),
				);
				const merged = new Map();
				for (const question of [...boardSpecific, ...boardAgnostic]) {
					merged.set(question.id, question);
				}
				questionBank = Array.from(merged.values());
			}
		}

		const examDate = context.scheduledExam?.date || formatDate();
		const questionSeed = buildQuestionSeed({
			cycle: normalizedCycle,
			classToken: context.classToken,
			board: context.board,
			examDate,
		});

		const questions = selectQuestionsDeterministically(
			questionBank,
			questionLimit,
			questionSeed,
		);
		const questionsWithDragDropTemplates = applyStaffDragDropTemplates(questions);
		const [dragDropConfigRows, attemptsUsed] = await Promise.all([
			this.getDragDropQuestionConfigs(questionsWithDragDropTemplates),
			countWrittenAttempts(studentId, context.cycleCode),
		]);
		const questionsWithDragDropConfig = applyDragDropQuestionConfigs(
			questionsWithDragDropTemplates,
			dragDropConfigRows,
		);

		const attemptsRemaining = Math.max(WRITTEN_ATTEMPT_LIMIT - attemptsUsed, 0);
		const attemptPolicy = {
			attemptsAllowed: WRITTEN_ATTEMPT_LIMIT,
			attemptsUsed,
			attemptsRemaining,
			canAttempt: true,
			enforced: false,
			reason: "Testing mode: re-attempts are temporarily enabled.",
		};

		const timeLimitMinutes = resolveDurationMinutes({
			cycle: normalizedCycle,
			scheduledExam: context.scheduledExam,
			writtenConfig,
			fallbackMinutes: cycleSettings.defaultDurationMinutes,
		});

		const passingPercentage = resolvePassingThreshold({
			cycle: normalizedCycle,
			questionLimit,
			scheduledExam: context.scheduledExam,
			writtenConfig,
			fallbackPercent: cycleSettings.defaultPassingPercentage,
		});

		return {
			...context,
			questionLimit,
			questions: questionsWithDragDropConfig,
			examDate,
			timeLimitMinutes,
			passingPercentage,
			attemptPolicy,
			frequency: cycleSettings.frequency,
		};
	}

	async getWrittenExam(studentId, cycle) {
		const normalizedCycle = normalizeCycle(cycle);
		const cycleSettings = WRITTEN_CYCLE_CONFIG[normalizedCycle];
		const bundle = await this.resolveWrittenExamBundle(studentId, normalizedCycle);

		return {
			cycle: normalizedCycle,
			cycleLabel: cycleSettings.label,
			frequency: cycleSettings.frequency,
			questionCount: cycleSettings.questions,
			examDate: bundle.examDate,
			timeLimitMinutes: bundle.timeLimitMinutes,
			passingPercentage: bundle.passingPercentage,
			attemptPolicy: bundle.attemptPolicy,
			questionRules: {
				questionSource: "Admin Question Bank",
				randomization: "Automatic from board-specific pool",
				sameClassSameDateSameQuestions: true,
				differentDateDifferentQuestions: true,
			},
			questions: bundle.questions.map(mapQuestionForStudent),
		};
	}

	async submitWrittenExam(studentId, cycle, answers) {
		const normalizedCycle = normalizeCycle(cycle);
		const bundle = await this.resolveWrittenExamBundle(studentId, normalizedCycle);

		const questions = bundle.questions;
		if (questions.length === 0) {
			throw new ApiError(400, "No theory questions are configured for this cycle.");
		}

		const answerMap = isPlainObject(answers) ? answers : {};
		let correct = 0;
		let total = 0;
		let answered = 0;
		const sectionScores = {};
		const typeScores = emptyTypeScores();
		const dragDropAttemptRows = [];

		for (const question of questions) {
			const section = question.section || "General";
			if (!sectionScores[section]) {
				sectionScores[section] = { correct: 0, total: 0 };
			}

			total += 1;
			sectionScores[section].total += 1;

			const typeKey = TYPE_LABEL_MAP[question.type]
				? question.type
				: "descriptive";
			if (!typeScores[typeKey]) {
				typeScores[typeKey] = {
					label: question.type || "Other",
					correct: 0,
					total: 0,
				};
			}
			typeScores[typeKey].total += 1;

			const answer = answerMap[question.id];
			const dragDropEvaluation =
				question.type === "drag-drop"
					? evaluateDragDropAnswer(question, answer)
					: null;
			const questionIsCorrect = dragDropEvaluation
				? dragDropEvaluation.isCorrect
				: isWrittenAnswerCorrect(question, answer);

			if (question.type === "drag-drop") {
				const dragDropRow = buildDragDropAttemptRow(
					question,
					answer,
					dragDropEvaluation,
				);

				if (dragDropRow) {
					dragDropAttemptRows.push(dragDropRow);
				}
			}

			if (isWrittenAnswerProvided(answer)) {
				answered += 1;
			}

			if (questionIsCorrect) {
				correct += 1;
				sectionScores[section].correct += 1;
				typeScores[typeKey].correct += 1;
			}
		}

		const incorrect = Math.max(total - correct, 0);
		const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
		const passed = percentage >= bundle.passingPercentage;
		const resultStatus = passed ? "Pass" : "Fail";
		const attemptDate = formatDate();
		const attemptTime = formatTime();
		const sectionScoreRows = Object.entries(sectionScores).map(
			([section, scores]) => ({
				section,
				correct: scores.correct,
				total: scores.total,
			}),
		);
		const answerRows = questions
			.map((question) => {
				const answer = answerMap[question.id];
				if (answer === undefined || answer === null || answer === "") {
					return null;
				}

				const serialized = serializeWrittenAnswer(question, answer);
				return {
					questionId: String(question.id),
					questionRef: String(question.id),
					...serialized,
					isCorrect: Boolean(
						question.type === "drag-drop"
							? evaluateDragDropAnswer(question, answer)?.isCorrect
							: isWrittenAnswerCorrect(question, answer),
					),
				};
			})
			.filter(Boolean);

		const createdAttempt = await prisma.$transaction(async (tx) => {
			const attempt = await tx.examAttempt.create({
				data: {
					examId: bundle.scheduledExam?.id || null,
					userId: studentId,
					cycle: bundle.cycleCode,
					examName: `${CYCLE_LABEL_MAP[bundle.cycleCode]} Theory`,
					date: attemptDate,
					time: attemptTime,
					score: `${correct}/${total}`,
					percentage,
					statusLabel: resultStatus,
					totalCorrect: correct,
					totalQuestions: total,
					metadata: {
						source: "written-theory",
						examDate: bundle.examDate,
						board: bundle.board || null,
						classToken: bundle.classToken,
						timeLimitMinutes: bundle.timeLimitMinutes,
						passingPercentage: bundle.passingPercentage,
						configuredQuestionCount: bundle.questionLimit,
						typeScores,
						answered,
						incorrect,
					},
				},
			});

			if (sectionScoreRows.length > 0) {
				await tx.examAttemptSectionScore.createMany({
					data: sectionScoreRows.map((row) => ({
						attemptId: attempt.id,
						...row,
					})),
				});
			}

			if (answerRows.length > 0) {
				await tx.examAnswer.createMany({
					data: answerRows.map((row) => ({
						attemptId: attempt.id,
						...row,
					})),
				});
			}

			if (dragDropAttemptRows.length > 0) {
				if (typeof tx.dragDropAttempt?.createMany === "function") {
					await tx.dragDropAttempt.createMany({
						data: dragDropAttemptRows.map((row) => ({
							...row,
							attemptId: attempt.id,
						})),
						skipDuplicates: true,
					});
				}
			}

			return attempt;
		});

		return {
			result: {
				correct,
				total,
				answered,
				incorrect,
				percentage,
				passed,
				passingPercentage: bundle.passingPercentage,
				sectionScores:
					Object.keys(sectionScores).length > 0
						? sectionScores
						: emptySectionScores(),
				typeScores,
			},
			attempt: {
				attemptNumber: bundle.attemptPolicy.attemptsUsed + 1,
				date: attemptDate,
				time: attemptTime,
			},
		};
	}

	async submitPracticalStage(studentId, stage, payload) {
		const stageKey = normalizeStage(stage);
		const practicalSnapshot = (await getSnapshot("practical_content")) || {};
		const fallbackProgress = isPlainObject(practicalSnapshot.practicalProgress)
			? practicalSnapshot.practicalProgress
			: {};

		let score = 0;
		if (stageKey === "stage1") {
			const practiceCount = Number(payload?.practiceCount || 0);
			score = Math.min(100, Math.max(60, 60 + practiceCount * 4));
		}

		if (stageKey === "stage2") {
			const targetNotes =
				practicalSnapshot?.practicalTunes?.sightReading?.notes || [];
			const recordedNotes = Array.isArray(payload?.notes) ? payload.notes : [];
			score = computeSightReadingScore(recordedNotes, targetNotes);
		}

		if (stageKey === "stage3") {
			const questions = Array.isArray(
				practicalSnapshot?.practicalTunes?.auralTest,
			)
				? practicalSnapshot.practicalTunes.auralTest
				: [];
			const answers = isPlainObject(payload?.answers) ? payload.answers : {};
			const correct = questions.reduce((count, question) => {
				if (answers[question.id] === question.correct) {
					return count + 1;
				}

				return count;
			}, 0);

			score =
				questions.length > 0
					? Math.round((correct / questions.length) * 100)
					: 0;
		}

		const passed = score >= STAGE_PASS_THRESHOLD[stageKey];

		const existing = await prisma.practicalStageProgress.findUnique({
			where: {
				userId_stage: {
					userId: studentId,
					stage: stageKey,
				},
			},
		});

		const fallbackStage = isPlainObject(fallbackProgress[stageKey])
			? fallbackProgress[stageKey]
			: {};

		await prisma.practicalStageProgress.upsert({
			where: {
				userId_stage: {
					userId: studentId,
					stage: stageKey,
				},
			},
			create: {
				userId: studentId,
				stage: stageKey,
				name: fallbackStage.name || STAGE_LABEL_MAP[stageKey],
				status: passed ? "COMPLETED" : "IN_PROGRESS",
				score,
				attempts: 1,
				maxAttempts: fallbackStage.maxAttempts || 15,
				minAttempts: fallbackStage.minAttempts || 10,
			},
			update: {
				status: passed ? "COMPLETED" : "IN_PROGRESS",
				score,
				attempts: (existing?.attempts || 0) + 1,
			},
		});

		await prisma.practicalAttempt.create({
			data: {
				userId: studentId,
				stage: STAGE_LABEL_MAP[stageKey],
				score,
				passed,
				payload,
			},
		});

		await prisma.examAttempt.create({
			data: {
				userId: studentId,
				cycle: "MONTHLY",
				examName: STAGE_LABEL_MAP[stageKey],
				date: formatDate(),
				time: formatTime(),
				score: `${score}%`,
				percentage: score,
				statusLabel: passed ? "Pass" : "Fail",
			},
		});

		const practicalRows = await prisma.practicalStageProgress.findMany({
			where: { userId: studentId },
		});

		const practicalProgress = buildPracticalProgress(
			practicalRows,
			fallbackProgress,
		);

		return {
			score,
			passed,
			practicalProgress,
		};
	}

	async getStudentAttempts(studentId) {
		const [examAttempts, practicalAttempts] = await Promise.all([
			prisma.examAttempt.findMany({
				where: { userId: studentId },
				orderBy: { createdAt: "desc" },
			}),
			prisma.practicalAttempt.findMany({
				where: { userId: studentId },
				orderBy: { createdAt: "desc" },
			}),
		]);

		return [
			...examAttempts.map((attempt) => ({
				...mapAttempt(attempt),
				_sortAt: attempt.createdAt,
			})),
			...practicalAttempts.map((attempt) => ({
				id: attempt.id,
				exam: attempt.stage,
				cycle: "Practical",
				date: formatDate(attempt.createdAt),
				time: formatTime(attempt.createdAt),
				score: `${attempt.score}%`,
				percentage: attempt.score,
				status: attempt.passed ? "Pass" : "Fail",
				_sortAt: attempt.createdAt,
			})),
		]
			.sort((left, right) => {
				const leftTime =
					left._sortAt instanceof Date ? left._sortAt.getTime() : 0;
				const rightTime =
					right._sortAt instanceof Date ? right._sortAt.getTime() : 0;
				return rightTime - leftTime;
			})
			.map(({ _sortAt, ...attempt }) => attempt);
	}

	async getStudentCertificates(studentId) {
		const certificates = await prisma.certificate.findMany({
			where: { userId: studentId },
			orderBy: { createdAt: "desc" },
		});

		return certificates.map((certificate) => ({
			id: certificate.id,
			quarter: certificate.quarter,
			level: certificate.level,
			instrument: certificate.instrument,
			date: certificate.date,
			status: certificate.status,
		}));
	}
}

export const studentService = new StudentService();
