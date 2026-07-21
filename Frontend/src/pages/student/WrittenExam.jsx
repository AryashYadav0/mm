import { useState, useEffect, useCallback, useRef } from "react";
import {
  BookOpen,
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Flag,
  ArrowUp,
  ArrowDown,
  Send,
  RotateCcw,
  Award,
  BarChart3,
  Eye,
  Timer,
  FileText,
  Layers,
} from "lucide-react";
import { studentApi } from "../../lib/apiClient";
import { isAnswerCorrect, isAnswerProvided } from "../../utils/examUtils";
import { useFetch } from "../../hooks/useFetch";
const cycleConfig = {
  monthly: {
    label: "Monthly",
    questions: 10,
    frequency: "Monthly (if no higher cycle)",
    attempts: "1 only",
    defaultTimeLimitMinutes: 15,
  },
  quarterly: {
    label: "Quarterly",
    questions: 25,
    frequency: "Every 3 months",
    attempts: "1 only",
    defaultTimeLimitMinutes: 40,
  },
  halfYearly: {
    label: "Half-Yearly",
    questions: 50,
    frequency: "Every 6 months",
    attempts: "1 only",
    defaultTimeLimitMinutes: 75,
  },
  yearly: {
    label: "Yearly",
    questions: 72,
    frequency: "Annual — highest priority",
    attempts: "1 only",
    defaultTimeLimitMinutes: 120,
  },
};

const cyclePriorityNote = "Yearly > Half-Yearly > Quarterly > Monthly";

const isStaffDragDropQuestion = (question) =>
  question?.type === "drag-drop" &&
  Array.isArray(question.dropZones) &&
  question.dropZones.length > 0;

const getQuestionText = (question) => {
  if (typeof question?.question === "string" && question.question.trim()) {
    return question.question;
  }

  if (
    typeof question?.questionText === "string" &&
    question.questionText.trim()
  ) {
    return question.questionText;
  }

  return "Place the missing bar-line in the correct slot.";
};

const clampNormalized = (value) => Math.max(0, Math.min(1, value));

const toFiniteNumber = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value.trim().replace(/%$/, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

const getNormalizedCoordinate = (value) => {
  const parsed = toFiniteNumber(value);
  if (parsed === null) {
    return null;
  }

  if (parsed >= 0 && parsed <= 1) {
    return clampNormalized(parsed);
  }

  if (parsed >= 0 && parsed <= 100) {
    return clampNormalized(parsed / 100);
  }

  return null;
};

const getDroppedPoint = (answer) => {
  if (answer && typeof answer === "object" && !Array.isArray(answer)) {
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

const WrittenExam = () => {
  const [state, setState] = useState("select");
  const [cycle, setCycle] = useState("monthly");
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showReview, setShowReview] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [remoteResult, setRemoteResult] = useState(null);
  const [examMeta, setExamMeta] = useState(null);
  const [questionsErrorMessage, setQuestionsErrorMessage] = useState("");
  const [dragOverZone, setDragOverZone] = useState(null);
  const [isDraggingBarLine, setIsDraggingBarLine] = useState(false);
  const [staffImageError, setStaffImageError] = useState(false);
  const [barLineImageError, setBarLineImageError] = useState(false);
  const timerRef = useRef(null);
  const config = cycleConfig[cycle];
  const loadQuestions = useCallback(
    () => studentApi.getWrittenExam(cycle),
    [cycle],
  );
  const { loading: questionsLoading, error: questionsError } = useFetch(
    loadQuestions,
    {
      onSuccess: (data) => {
        setQuestionsErrorMessage("");
        setExamMeta(data || null);
        if (data?.questions?.length) {
          setQuestions(data.questions);
          return;
        }

        setQuestions([]);
      },
      onError: (nextError) => {
        setExamMeta(null);
        setQuestions([]);
        const apiMessage = String(nextError?.message || "").trim();
        if (apiMessage.toLowerCase().includes("authentication") || apiMessage.toLowerCase().includes("unauthorized") || apiMessage.toLowerCase().includes("token")) {
          setQuestionsErrorMessage("Student login required. Please login again as student and retry.");
          return;
        }
        setQuestionsErrorMessage(apiMessage || "Unable to load questions from backend. Please retry.");
      },
    },
  );

  const getDefaultDragDropAnswer = (question) => {
    if (isStaffDragDropQuestion(question)) {
      return null;
    }

    if (Array.isArray(question.items)) {
      return [...question.items];
    }

    return null;
  };

  const startExam = () => {
    if (questionsLoading || questions.length === 0) {
      return;
    }

    const timeLimitMinutes =
      Number(examMeta?.timeLimitMinutes) || config.defaultTimeLimitMinutes;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setAnswers(
      questions.map((q2) => ({
        questionId: q2.id,
        answer: q2.type === "drag-drop" ? getDefaultDragDropAnswer(q2) : "",
        flagged: false,
      })),
    );
    setTimeLeft(timeLimitMinutes * 60);
    setCurrentQ(0);
    setRemoteResult(null);
    setDragOverZone(null);
    setIsDraggingBarLine(false);
    setStaffImageError(false);
    setBarLineImageError(false);
    setState("exam");
  };
  useEffect(() => {
    if (state !== "exam") {
      return undefined;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          setState("results");
          return 0;
        }

        return prev - 1;
      });
    }, 1e3);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [state]);

  useEffect(() => {
    setDragOverZone(null);
    setIsDraggingBarLine(false);
    setStaffImageError(false);
    setBarLineImageError(false);
  }, [currentQ, state]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };
  const updateAnswer = useCallback((qId, val) => {
    setAnswers((prev) =>
      prev.map((a) => (a.questionId === qId ? { ...a, answer: val } : a)),
    );
  }, []);
  const toggleFlag = useCallback((qId) => {
    setAnswers((prev) =>
      prev.map((a) =>
        a.questionId === qId ? { ...a, flagged: !a.flagged } : a,
      ),
    );
  }, []);
  const moveItem = (qId, idx, dir) => {
    const ans2 = answers.find((a) => a.questionId === qId);
    if (!ans2 || !Array.isArray(ans2.answer)) return;
    const arr = [...ans2.answer];
    const newIdx = dir === "up" ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= arr.length) return;
    [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
    updateAnswer(qId, arr);
  };

  const handleBarLineDragStart = (e) => {
    e.dataTransfer.setData("text/plain", "music-barline");
    e.dataTransfer.effectAllowed = "move";
    setIsDraggingBarLine(true);
  };

  const handleBarLineDragEnd = () => {
    setIsDraggingBarLine(false);
    setDragOverZone(null);
  };

  const handleStaffDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverZone("staff-active");
  };

  const handleStaffDragLeave = () => {
    setDragOverZone(null);
  };

  const handleStaffDrop = (e, qId) => {
    e.preventDefault();
    const transferToken = e.dataTransfer.getData("text/plain");
    if (
      transferToken &&
      transferToken !== "music-barline" &&
      transferToken !== "barline"
    ) {
      setDragOverZone(null);
      setIsDraggingBarLine(false);
      return;
    }

    const dropRect = e.currentTarget.getBoundingClientRect();
    if (dropRect.width <= 0 || dropRect.height <= 0) {
      setDragOverZone(null);
      setIsDraggingBarLine(false);
      return;
    }

    const rawX = e.clientX - dropRect.left;
    const rawY = e.clientY - dropRect.top;

    if (
      rawX < 0 ||
      rawY < 0 ||
      rawX > dropRect.width ||
      rawY > dropRect.height
    ) {
      setDragOverZone(null);
      setIsDraggingBarLine(false);
      return;
    }

    const droppedX = clampNormalized(rawX / dropRect.width);
    const droppedY = clampNormalized(rawY / dropRect.height);

    setDragOverZone(null);
    setIsDraggingBarLine(false);
    updateAnswer(qId, {
      droppedX: Number(droppedX.toFixed(4)),
      droppedY: Number(droppedY.toFixed(4)),
    });
  };

  const undoPlacedBarLine = (qId) => {
    updateAnswer(qId, null);
    setDragOverZone(null);
    setIsDraggingBarLine(false);
  };

  const renderBarLineToken = (question, mode = "source") => {
    const sourceMode = mode === "source";
    const width = sourceMode ? 20 : 6;
    const height = sourceMode ? 64 : 72;

    if (!barLineImageError && typeof question?.barLineImage === "string") {
      return (
        <img
          src={question.barLineImage}
          alt="Bar line"
          onError={() => setBarLineImageError(true)}
          className="object-contain"
          style={{ width, height }}
        />
      );
    }

    return (
      <div
        aria-hidden="true"
        style={{
          width: sourceMode ? 4 : 4,
          height,
          background: "#111827",
          borderRadius: 2,
        }}
      />
    );
  };

  const calcScore = () => {
    let correct = 0;
    let total = 0;
    const sectionScores = {};
    questions.forEach((q2) => {
      const ans2 = answers.find((a) => a.questionId === q2.id);
      const section = q2.section;
      if (!sectionScores[section])
        sectionScores[section] = { correct: 0, total: 0 };
      sectionScores[section].total++;
      total++;
      if (isAnswerCorrect(q2, ans2?.answer)) {
        correct++;
        sectionScores[section].correct++;
      }
    });
    return {
      correct,
      total,
      sectionScores,
      percentage: Math.round((correct / total) * 100),
    };
  };
  const submitExam = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const payload = answers.reduce((acc, item) => {
      acc[item.questionId] = item.answer;
      return acc;
    }, {});

    try {
      const submission = await studentApi.submitWrittenExam(cycle, payload);
      setRemoteResult(submission?.result || null);
    } catch {
      setRemoteResult(null);
    }

    setState("results");
  };
  if (state === "select") {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Theory of Music</h1>
          <p className="text-gray-500 mt-2">
            Select an exam cycle to begin your theory assessment
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Object.entries(cycleConfig).map(([key, cfg]) => {
            return (
              <button
                key={key}
                onClick={() => {
                  if (key !== cycle) {
                    setQuestions([]);
                  }
                  setCycle(key);
                  setState("instructions");
                }}
                className="p-6 rounded-2xl border-2 border-gray-200 bg-white text-left transition-all group hover:shadow-lg hover:border-indigo-400"
              >
                <div className="flex items-start justify-between">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center bg-indigo-100"
                  >
                    <BookOpen className="w-6 h-6 text-indigo-600" />
                  </div>
                  <span className="text-xs bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-full font-medium">
                    Open
                  </span>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mt-4">
                  {cfg.label} Exam
                </h3>
                <div className="flex gap-4 mt-3 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <FileText className="w-4 h-4" /> {cfg.questions} Questions
                  </span>
                  <span className="flex items-center gap-1">
                    <Timer className="w-4 h-4" /> Teacher-set time
                  </span>
                </div>
                <div className="mt-3 flex gap-2">
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                    MCQ
                  </span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                    Drag & Drop
                  </span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                    Descriptive
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-gray-600">
                  <div className="rounded-lg bg-gray-50 px-3 py-2">
                    <span className="block font-semibold text-gray-800">
                      {cfg.attempts}
                    </span>
                    Attempts
                  </div>
                  <div className="rounded-lg bg-gray-50 px-3 py-2">
                    <span className="block font-semibold text-gray-800">
                      {cfg.frequency}
                    </span>
                    Frequency
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/80 p-4 text-sm text-indigo-900">
          Conflict rule: <span className="font-semibold">{cyclePriorityNote}</span>. Larger cycle overrides smaller cycles in the same month.
        </div>
      </div>
    );
  }
  if (state === "instructions") {
    return (
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => setState("select")}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-6 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Selection
        </button>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 bg-linear-to-r from-indigo-600 to-purple-600 text-white">
            <h2 className="text-2xl font-bold">
              {config.label} Theory of Music
            </h2>
            <p className="text-indigo-200 mt-1">
              Please read all instructions carefully before starting
            </p>
          </div>
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-3 gap-4">
              {[
                {
                  label: "Questions",
                  value: examMeta?.questionCount || config.questions,
                  icon: FileText,
                },
                {
                  label: "Duration",
                  value: `${examMeta?.timeLimitMinutes || config.defaultTimeLimitMinutes} min`,
                  icon: Clock,
                },
                {
                  label: "Attempts",
                  value: "Testing mode",
                  icon: Award,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="text-center p-3 bg-gray-50 rounded-xl"
                >
                  <item.icon className="w-5 h-5 mx-auto text-indigo-500 mb-1" />
                  <p className="text-lg font-bold text-gray-800">
                    {item.value}
                  </p>
                  <p className="text-xs text-gray-500">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-gray-800 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-500" /> Question Types
              </h4>
              {[
                {
                  type: "MCQ",
                  desc: "Choose the correct answer from 4 options",
                  color: "bg-blue-50 text-blue-700 border-blue-200",
                },
                {
                  type: "Drag & Drop",
                  desc: "Drag the missing bar-line to the correct staff slot",
                  color: "bg-purple-50 text-purple-700 border-purple-200",
                },
                {
                  type: "Descriptive",
                  desc: "Write a detailed answer in the text area",
                  color: "bg-amber-50 text-amber-700 border-amber-200",
                },
              ].map((item) => (
                <div
                  key={item.type}
                  className={`p-3 rounded-xl border ${item.color}`}
                >
                  <p className="font-semibold text-sm">{item.type}</p>
                  <p className="text-xs opacity-80 mt-0.5">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800">
                  <p className="font-semibold">Important Notes:</p>
                  <ul className="mt-1 space-y-1 text-amber-700 list-disc list-inside text-xs">
                    <li>The timer starts as soon as you click "Start Exam"</li>
                    <li>You can navigate between questions freely</li>
                    <li>Flag questions for review before submitting</li>
                    <li>Testing mode currently keeps re-attempts open</li>
                    <li>Results are displayed immediately after submission</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={startExam}
                disabled={questionsLoading || questions.length === 0}
                className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <BookOpen className="w-5 h-5" />{" "}
                {questionsLoading ? "Loading Questions..." : "Start Exam"}
              </button>
              <button
                onClick={() => setState("select")}
                className="px-6 py-3 border border-gray-300 rounded-xl font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
            {questionsError && (
              <p className="text-sm text-red-600 text-center">
                {questionsErrorMessage || "Unable to load questions from backend. Please retry."}
              </p>
            )}
            {!questionsLoading && !questionsError && questions.length === 0 && (
              <p className="text-sm text-amber-600 text-center">
                No questions are configured for this cycle yet.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }
  if (state === "results") {
    const result = remoteResult || calcScore();
    const passed = result.percentage >= 60;
    return (
      <div className="max-w-3xl mx-auto">
        <div
          className={`rounded-2xl p-8 text-white text-center ${passed ? "bg-linear-to-br from-emerald-500 to-emerald-700" : "bg-linear-to-br from-red-500 to-red-700"}`}
        >
          <div
            className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center ${passed ? "bg-white/20" : "bg-white/20"}`}
          >
            {passed ? (
              <CheckCircle2 className="w-10 h-10" />
            ) : (
              <XCircle className="w-10 h-10" />
            )}
          </div>
          <h2 className="text-3xl font-bold mt-4">
            {passed ? "Congratulations!" : "Keep Practicing!"}
          </h2>
          <p className="text-white/80 mt-2">
            {passed
              ? "You have successfully passed the exam"
              : "Review your mistakes and prepare for the next cycle"}
          </p>
          <div className="mt-6 flex justify-center gap-8">
            <div>
              <p className="text-4xl font-bold">
                {result.correct}/{result.total}
              </p>
              <p className="text-sm text-white/70">Score</p>
            </div>
            <div className="w-px bg-white/20" />
            <div>
              <p className="text-4xl font-bold">{result.percentage}%</p>
              <p className="text-sm text-white/70">Percentage</p>
            </div>
            <div className="w-px bg-white/20" />
            <div>
              <p className="text-4xl font-bold">{passed ? "PASS" : "FAIL"}</p>
              <p className="text-sm text-white/70">Status</p>
            </div>
          </div>
        </div>

        {/* Section Breakdown */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mt-6 overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-gray-800">
              Section-wise Performance
            </h3>
          </div>
          <div className="p-5 space-y-3">
            {Object.entries(result.sectionScores).map(([section, scores]) => {
              const pct = Math.round((scores.correct / scores.total) * 100);
              return (
                <div key={section}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-gray-700">
                      {section}
                    </span>
                    <span className="text-sm font-bold text-gray-800">
                      {scores.correct}/{scores.total} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${pct >= 80 ? "bg-emerald-500" : pct >= 60 ? "bg-amber-500" : "bg-red-500"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Answer Review */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mt-6 overflow-hidden">
          <button
            onClick={() => setShowReview(!showReview)}
            className="w-full p-5 flex items-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <Eye className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-gray-800">Review Answers</h3>
            <ChevronRight
              className={`w-4 h-4 text-gray-400 ml-auto transition-transform ${showReview ? "rotate-90" : ""}`}
            />
          </button>
          {showReview && (
            <div className="px-5 pb-5 space-y-4 animate-fade-in">
              {questions.map((q2, i) => {
                const ans2 = answers.find((a) => a.questionId === q2.id);
                const isCorrect = isAnswerCorrect(q2, ans2?.answer);
                return (
                  <div
                    key={q2.id}
                    className={`p-4 rounded-xl border ${isCorrect ? "border-emerald-200 bg-emerald-50/50" : "border-red-200 bg-red-50/50"}`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold mt-0.5
                        ${isCorrect ? "bg-emerald-500 text-white" : "bg-red-500 text-white"}`}
                      >
                        {i + 1}
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">
                          {getQuestionText(q2)}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Section: {q2.section} · Type: {q2.type.toUpperCase()}
                        </p>
                        {q2.type === "mcq" && (
                          <div className="mt-2 space-y-1">
                            {q2.options?.map((opt, oi) => (
                              <div
                                key={`${q2.id}-${opt}`}
                                className={`text-xs px-3 py-1.5 rounded-lg
                                ${oi === q2.correct ? "bg-emerald-100 text-emerald-800 font-semibold" : oi === ans2?.answer && oi !== q2.correct ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-600"}`}
                              >
                                {oi === q2.correct && "\u2713 "}
                                {oi === ans2?.answer &&
                                  oi !== q2.correct &&
                                  "\u2717 "}
                                {opt}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={() => {
              setState("select");
              setAnswers([]);
            }}
            className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-5 h-5" /> Try Another Exam
          </button>
        </div>
      </div>
    );
  }
  const q = questions[currentQ];
  const ans = answers[currentQ];
  if (!q) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-amber-800">
        No questions are available for this exam cycle.
      </div>
    );
  }
  const droppedPoint = getDroppedPoint(ans?.answer);
  const markerY = droppedPoint ? clampNormalized(droppedPoint.y) : null;
  const answeredCount = answers.filter((answerItem) =>
    isAnswerProvided(answerItem.answer),
  ).length;
  return (
    <div className="max-w-6xl mx-auto">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-gray-800">
            {config.label} Theory of Music
          </h3>
          <p className="text-xs text-gray-400">
            Question {currentQ + 1} of {questions.length}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end text-xs text-gray-500">
            <span>{examMeta?.questionCount || config.questions} Questions</span>
            <span>{examMeta?.frequency || config.frequency}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-500">Answered:</span>
            <span className="font-bold text-indigo-600">
              {answeredCount}/{questions.length}
            </span>
          </div>
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-sm font-bold
            ${timeLeft < 120 ? "bg-red-100 text-red-700" : timeLeft < 300 ? "bg-amber-100 text-amber-700" : "bg-indigo-100 text-indigo-700"}`}
          >
            <Clock className="w-4 h-4" />
            {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Question Area */}
        <div className="flex-1">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Question Header */}
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm">
                  Q{currentQ + 1}
                </span>
                <div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${q.type === "mcq" ? "bg-blue-100 text-blue-700" : q.type === "drag-drop" ? "bg-purple-100 text-purple-700" : "bg-amber-100 text-amber-700"}`}
                  >
                    {q.type === "mcq"
                      ? "Multiple Choice"
                      : q.type === "drag-drop"
                        ? "Drag & Drop"
                        : "Descriptive"}
                  </span>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Section: {q.section}
                  </p>
                </div>
              </div>
              <button
                onClick={() => toggleFlag(q.id)}
                className={`p-2 rounded-lg transition-colors ${ans?.flagged ? "bg-amber-100 text-amber-600" : "hover:bg-gray-100 text-gray-400"}`}
              >
                <Flag className="w-5 h-5" />
              </button>
            </div>

            {/* Question Content */}
            <div className="p-6">
              <p className="text-lg font-semibold text-gray-800 mb-6">
                {getQuestionText(q)}
              </p>

              {/* MCQ Options */}
              {q.type === "mcq" && q.options && (
                <div className="space-y-3">
                  {q.options.map((opt, i) => (
                    <button
                      key={`${q.id}-${opt}`}
                      onClick={() => updateAnswer(q.id, i)}
                      className={`w-full p-4 rounded-xl border-2 text-left transition-all flex items-center gap-3
                        ${ans?.answer === i ? "border-indigo-500 bg-indigo-50 shadow-md shadow-indigo-500/10" : "border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30"}`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0
                        ${ans?.answer === i ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-500"}`}
                      >
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span
                        className={`text-sm ${ans?.answer === i ? "text-indigo-700 font-medium" : "text-gray-700"}`}
                      >
                        {opt}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Drag and Drop */}
              {q.type === "drag-drop" && isStaffDragDropQuestion(q) && (
                <div className="space-y-4">
                  <div className="overflow-x-auto pb-1">
                    <div className="flex items-start gap-4 min-w-245">
                      <div className="w-55 shrink-0">
                        <p className="text-sm font-semibold text-gray-700 mb-2">
                          Answer options:
                        </p>
                        <div className="rounded-xl border-2 border-dashed border-gray-300 bg-white w-55 h-42.5 px-3 pt-3 pb-2 flex flex-col">
                          <div className="flex-1 flex items-center justify-center">
                            <div
                              draggable
                              onDragStart={handleBarLineDragStart}
                              onDragEnd={handleBarLineDragEnd}
                              className="mx-auto w-16 h-20 rounded-lg border border-dashed border-gray-300 bg-white flex items-center justify-center cursor-grab"
                              style={{
                                opacity: isDraggingBarLine ? 0.35 : undefined,
                                transform: isDraggingBarLine
                                  ? "scale(0.97)"
                                  : "scale(1)",
                              }}
                            >
                              {renderBarLineToken(q, "source")}
                            </div>
                          </div>
                          <div className="border-t border-dashed border-gray-300 mt-2" />
                          <p className="text-[11px] text-gray-500 text-center mt-2">
                            {ans?.answer
                              ? "Placed on staff. Drag again to reposition."
                              : "Drag and drop anywhere on the full music string."}
                          </p>
                        </div>
                        {ans?.answer && (
                          <button
                            onClick={() => undoPlacedBarLine(q.id)}
                            className="mt-2 text-xs font-semibold text-gray-600 underline decoration-dotted"
                          >
                            Clear Placement
                          </button>
                        )}
                      </div>
                      <div className="w-185 shrink-0">
                        <div
                          onDragOver={handleStaffDragOver}
                          onDrop={(e) => handleStaffDrop(e, q.id)}
                          onDragLeave={handleStaffDragLeave}
                          className="relative overflow-hidden rounded-xl border border-gray-200 bg-white w-185 h-30"
                        >
                          {!staffImageError &&
                          typeof q.staffImage === "string" ? (
                            <img
                              src={q.staffImage}
                              alt="Staff"
                              className="w-full h-full object-contain"
                              onError={() => setStaffImageError(true)}
                            />
                          ) : (
                            <div
                              className="w-full h-full"
                              style={{
                                backgroundColor: "#fff",
                                backgroundImage:
                                  "repeating-linear-gradient(to bottom, transparent 0px, transparent 24px, #111 24px, #111 26px)",
                                backgroundSize: "100% 26px",
                              }}
                            />
                          )}

                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background:
                                dragOverZone === "staff-active"
                                  ? "rgba(232,66,106,0.08)"
                                  : "transparent",
                              transition: "background-color 0.2s ease",
                            }}
                          />

                          {droppedPoint !== null && (
                            <div
                              className="pointer-events-none absolute flex items-center justify-center"
                              style={{
                                left: `${droppedPoint.x * 100}%`,
                                top: `${(markerY ?? 0.5) * 100}%`,
                                height: "74%",
                                width: 20,
                                transform: "translate(-50%, -50%)",
                              }}
                            >
                              {renderBarLineToken(q, "zone")}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Drag and Drop (Legacy Reorder) */}
              {q.type === "drag-drop" &&
                !isStaffDragDropQuestion(q) &&
                Array.isArray(ans?.answer) && (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-500 mb-3">
                      Use the arrow buttons to rearrange items in the correct
                      order:
                    </p>
                    {ans.answer.map((item, i) => (
                      <div
                        key={`${q.id}-${item}-${i}`}
                        className="flex items-center gap-2"
                      >
                        <span className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold shrink-0">
                          {i + 1}
                        </span>
                        <div className="flex-1 p-3 rounded-xl bg-purple-50 border border-purple-200 text-sm font-medium text-purple-800">
                          {item}
                        </div>
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => moveItem(q.id, i, "up")}
                            disabled={i === 0}
                            className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-30 transition-colors"
                          >
                            <ArrowUp className="w-3.5 h-3.5 text-gray-600" />
                          </button>
                          <button
                            onClick={() => moveItem(q.id, i, "down")}
                            disabled={i === ans.answer.length - 1}
                            className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-30 transition-colors"
                          >
                            <ArrowDown className="w-3.5 h-3.5 text-gray-600" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              {/* Descriptive */}
              {q.type === "descriptive" && (
                <div>
                  <textarea
                    value={typeof ans?.answer === "string" ? ans.answer : ""}
                    onChange={(e) => updateAnswer(q.id, e.target.value)}
                    placeholder="Write your answer here..."
                    rows={6}
                    className="w-full p-4 border-2 border-gray-200 rounded-xl text-sm text-gray-700 focus:border-indigo-500 focus:outline-none resize-none transition-colors"
                  />
                  <p className="text-xs text-gray-400 mt-2">
                    {typeof ans?.answer === "string" ? ans.answer.length : 0}{" "}
                    characters written
                  </p>
                </div>
              )}
            </div>

            {/* Navigation */}
            <div className="p-4 border-t border-gray-100 flex items-center justify-between">
              <button
                onClick={() => setCurrentQ(Math.max(0, currentQ - 1))}
                disabled={currentQ === 0}
                className="px-4 py-2 flex items-center gap-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              {currentQ < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentQ(currentQ + 1)}
                  className="px-4 py-2 flex items-center gap-2 text-sm font-medium bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={submitExam}
                  className="px-6 py-2 flex items-center gap-2 text-sm font-medium bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
                >
                  <Send className="w-4 h-4" /> Submit Exam
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Question Navigation Panel */}
        <div className="lg:w-64 shrink-0">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-6">
            <div className="p-4 border-b border-gray-100">
              <h4 className="font-bold text-gray-800 text-sm">
                Question Navigator
              </h4>
              <div className="mt-2 flex gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-indigo-500" /> Answered
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-amber-500" /> Flagged
                </span>
              </div>
            </div>
            <div className="p-4 grid grid-cols-5 gap-2">
              {questions.map((question, i) => {
                const a = answers[i];
                const answered = isAnswerProvided(a?.answer);
                const flagged = a?.flagged;
                return (
                  <button
                    key={question.id}
                    onClick={() => setCurrentQ(i)}
                    className={`w-full aspect-square rounded-lg text-xs font-bold flex items-center justify-center transition-all
                      ${i === currentQ ? "ring-2 ring-indigo-600 ring-offset-2" : ""}
                      ${flagged ? "bg-amber-100 text-amber-700 border border-amber-300" : answered ? "bg-indigo-500 text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="p-4 border-t border-gray-100">
              <button
                onClick={submitExam}
                className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" /> Submit Exam
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export { WrittenExam };

//Abhishek
