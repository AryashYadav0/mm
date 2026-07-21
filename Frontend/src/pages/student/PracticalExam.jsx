import React, { useCallback, useState, useEffect, useRef } from "react";
import {
  Music,
  Play,
  Pause,
  RotateCcw,
  Lock,
  CheckCircle2,
  Clock,
  ChevronRight,
  Volume2,
  Headphones,
  Mic,
  AlertTriangle,
  Award,
  Target,
  BarChart3,
  ArrowRight,
  Disc3,
  Waves,
  Ear
} from "lucide-react";
import { studentApi } from "../../lib/apiClient";

const waveformBars = Array.from({ length: 40 }, (_, index) => ({
  id: `bar-${index}`,
  delay: `${index * 0.05}s`,
  height: `${20 + Math.sin(index * 0.5) * 30 + (index * 3) % 15}%`,
}));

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

const calculateTuneMatchingScore = (practiceAttempts) => Math.min(100, Math.max(60, 60 + practiceAttempts * 4));

const calculateSightReadingScore = (recordedNotes, targetNotes) => {
  if (!Array.isArray(targetNotes) || targetNotes.length === 0) {
    return 0;
  }

  const matchedCount = recordedNotes.reduce((count, note, index) => {
    if (note === targetNotes[index]) {
      return count + 1;
    }

    return count;
  }, 0);

  const accuracyScore = matchedCount / targetNotes.length * 80;
  const completionBonus = Math.min(1, recordedNotes.length / targetNotes.length) * 20;

  return Math.round(accuracyScore + completionBonus);
};

const PracticalExam = () => {
  const [practicalTunes, setPracticalTunes] = useState(EMPTY_PRACTICAL_TUNES);
  const [practicalProgress, setPracticalProgress] = useState(DEFAULT_PRACTICAL_PROGRESS);
  const [contentLoading, setContentLoading] = useState(true);
  const [contentError, setContentError] = useState(null);
  const [view, setView] = useState("overview");
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);
  const [s2Timer, setS2Timer] = useState(120);
  const [s2Running, setS2Running] = useState(false);
  const [s2Notes, setS2Notes] = useState([]);
  const [auralAnswers, setAuralAnswers] = useState({});
  const [auralQ, setAuralQ] = useState(0);
  const [resultData, setResultData] = useState(null);
  const [practiceCount, setPracticeCount] = useState(0);
  const playInterval = useRef(null);
  const timerInterval = useRef(null);

  const loadPracticalContent = useCallback(() => {
    let active = true;
    setContentLoading(true);
    setContentError(null);

    studentApi
      .getPracticalContent()
      .then((data) => {
        if (!active) {
          return;
        }

        const nextTunes = data?.practicalTunes || EMPTY_PRACTICAL_TUNES;
        setPracticalTunes(nextTunes);
        setPracticalProgress(
          data?.practicalProgress || DEFAULT_PRACTICAL_PROGRESS,
        );
        setS2Timer(Number(nextTunes?.sightReading?.timeLimit) || 120);
        setPracticeCount(
          Number(nextTunes?.tuneMatching?.practiceAttempts) ||
            Number(data?.practicalProgress?.stage1?.attempts) ||
            0,
        );
      })
      .catch((error) => {
        if (active) {
          setContentError(error);
        }
      })
      .finally(() => {
        if (active) {
          setContentLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => loadPracticalContent(), [loadPracticalContent]);

  const hasPracticalContent =
    practicalTunes.tuneMatching.notes.length > 0 ||
    practicalTunes.sightReading.notes.length > 0 ||
    practicalTunes.auralTest.length > 0;

  const stages = [
    {
      id: "stage1",
      number: 1,
      name: "Tune Matching",
      icon: Music,
      status: practicalProgress.stage1.status,
      score: practicalProgress.stage1.score,
      attempts: practicalProgress.stage1.attempts,
      description: "Listen to a tune and reproduce it on your instrument. Practice throughout the semester and attempt before the deadline.",
      color: "from-indigo-500 to-indigo-600",
      bgColor: "bg-indigo-50",
      borderColor: "border-indigo-200"
    },
    {
      id: "stage2",
      number: 2,
      name: "Sight Reading",
      icon: Waves,
      status: practicalProgress.stage2.status,
      score: practicalProgress.stage2.score,
      attempts: practicalProgress.stage2.attempts,
      description: "A random tune is played. Reproduce it within the time limit with sufficient accuracy to pass.",
      color: "from-purple-500 to-purple-600",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-200"
    },
    {
      id: "stage3",
      number: 3,
      name: "Aural Test",
      icon: Ear,
      status: practicalProgress.stage3.status,
      score: practicalProgress.stage3.score,
      attempts: practicalProgress.stage3.attempts,
      description: "Listen to musical samples and answer questions about pitch, tempo, volume, and duration.",
      color: "from-pink-500 to-rose-600",
      bgColor: "bg-pink-50",
      borderColor: "border-pink-200"
    }
  ];
  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      if (playInterval.current) {
        clearInterval(playInterval.current);
        playInterval.current = null;
      }
    } else {
      if (playProgress >= 100) {
        setPlayProgress(0);
      }

      setIsPlaying(true);

      if (playInterval.current) {
        clearInterval(playInterval.current);
      }

      playInterval.current = setInterval(() => {
        setPlayProgress((p) => {
          if (p >= 100) {
            setIsPlaying(false);
            if (playInterval.current) {
              clearInterval(playInterval.current);
              playInterval.current = null;
            }
            return 0;
          }
          return p + 2;
        });
      }, 100);
    }
  };

  useEffect(() => () => {
    if (playInterval.current) {
      clearInterval(playInterval.current);
      playInterval.current = null;
    }

    if (timerInterval.current) {
      clearInterval(timerInterval.current);
      timerInterval.current = null;
    }
  }, []);

  useEffect(() => {
    if (!s2Running) {
      return undefined;
    }

    timerInterval.current = setInterval(() => {
      setS2Timer((t) => {
        if (t <= 1) {
          setS2Running(false);
          if (timerInterval.current) {
            clearInterval(timerInterval.current);
            timerInterval.current = null;
          }

          return 0;
        }

        return t - 1;
      });
    }, 1e3);

    return () => {
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
        timerInterval.current = null;
      }
    };
  }, [s2Running]);
  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };
  const pianoKeys = ["C4", "D4", "E4", "F4", "F#4", "G4", "A4", "B4", "C5", "D5"];
  const blackKeys = /* @__PURE__ */ new Set(["F#4"]);
  const addNote = (note) => {
    if (s2Notes.length < 10) setS2Notes([...s2Notes, note]);
  };
  const submitStage1 = async () => {
    const nextPracticeCount = practiceCount + 1;
    setPracticeCount(nextPracticeCount);
    const score = calculateTuneMatchingScore(nextPracticeCount);
    try {
      const response = await studentApi.submitPracticalStage("stage1", {
        practiceCount: nextPracticeCount,
      });
      if (response?.practicalProgress) {
        setPracticalProgress(response.practicalProgress);
      }
      setResultData({
        stage: "Tune Matching",
        score: response?.score ?? score,
        passed: response?.passed ?? score >= 75,
      });
    } catch {
      setResultData({ stage: "Tune Matching", score, passed: score >= 75 });
    }
    setView("result");
  };
  const submitStage2 = async () => {
    setS2Running(false);
    if (timerInterval.current) {
      clearInterval(timerInterval.current);
      timerInterval.current = null;
    }
    const score = calculateSightReadingScore(
      s2Notes,
      practicalTunes.sightReading.notes,
    );
    try {
      const response = await studentApi.submitPracticalStage("stage2", {
        notes: s2Notes,
      });
      if (response?.practicalProgress) {
        setPracticalProgress(response.practicalProgress);
      }
      setResultData({
        stage: "Sight Reading",
        score: response?.score ?? score,
        passed: response?.passed ?? score >= 75,
      });
    } catch {
      setResultData({ stage: "Sight Reading", score, passed: score >= 75 });
    }
    setView("result");
  };
  const submitStage3 = async () => {
    try {
      const response = await studentApi.submitPracticalStage("stage3", {
        answers: auralAnswers,
      });
      if (response?.practicalProgress) {
        setPracticalProgress(response.practicalProgress);
      }
      setResultData({
        stage: "Aural Test",
        score: response?.score ?? 0,
        passed: response?.passed ?? false,
      });
    } catch {
      setResultData({ stage: "Aural Test", score: 0, passed: false });
    }
    setView("result");
  };

  if (contentLoading) {
    return <div className="max-w-3xl mx-auto rounded-2xl border border-gray-100 bg-white p-6 text-center text-gray-600">
        Loading practical exam content...
      </div>;
  }

  if (contentError || !hasPracticalContent) {
    return <div className="max-w-3xl mx-auto rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-semibold text-red-700">Unable to load practical exam content from backend.</p>
        <button
      onClick={loadPracticalContent}
      className="mt-4 px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors"
    >
          Retry
        </button>
      </div>;
  }

  if (view === "result" && resultData) {
    return <div className="max-w-xl mx-auto">
        <div className={`rounded-2xl p-8 text-white text-center ${resultData.passed ? "bg-gradient-to-br from-emerald-500 to-emerald-700" : "bg-gradient-to-br from-red-500 to-red-700"}`}>
          <div className="w-20 h-20 rounded-full mx-auto flex items-center justify-center bg-white/20">
            {resultData.passed ? <CheckCircle2 className="w-10 h-10" /> : <AlertTriangle className="w-10 h-10" />}
          </div>
          <h2 className="text-2xl font-bold mt-4">{resultData.stage}</h2>
          <p className="text-white/80 mt-1">{resultData.passed ? "You have passed this stage!" : "Try again to improve your score"}</p>
          <div className="mt-6 flex justify-center gap-6">
            <div>
              <p className="text-4xl font-bold">{resultData.score}%</p>
              <p className="text-sm text-white/70">Score</p>
            </div>
            <div className="w-px bg-white/20" />
            <div>
              <p className="text-4xl font-bold">{resultData.passed ? "PASS" : "FAIL"}</p>
              <p className="text-sm text-white/70">Status</p>
            </div>
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          <button
      onClick={() => {
        setView("overview");
        setResultData(null);
        setS2Notes([]);
        setAuralAnswers({});
        setAuralQ(0);
        setS2Timer(120);
        setPlayProgress(0);
        setIsPlaying(false);
      }}
      className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
    >
            <RotateCcw className="w-5 h-5" /> Back to Stages
          </button>
        </div>
      </div>;
  }
  if (view === "stage1") {
    return <div className="max-w-3xl mx-auto">
        <button onClick={() => setView("overview")} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4 text-sm transition-colors">
          <ChevronRight className="w-4 h-4 rotate-180" /> Back to Stages
        </button>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                <Music className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Stage 1: Tune Matching</h2>
                <p className="text-indigo-200 text-sm">Listen, practice, and perform</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {
      /* Tune Info */
    }
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
              <h4 className="font-bold text-indigo-800">{practicalTunes.tuneMatching.title}</h4>
              <div className="flex gap-4 mt-2 text-sm text-indigo-600">
                <span>Tempo: {practicalTunes.tuneMatching.tempo} BPM</span>
                <span>Duration: {practicalTunes.tuneMatching.duration}</span>
                <span>Difficulty: {practicalTunes.tuneMatching.difficulty}</span>
              </div>
            </div>

            {
      /* Audio Player */
    }
            <div className="p-5 bg-gray-50 rounded-xl border border-gray-200">
              <div className="flex items-center gap-4">
                <button
      onClick={togglePlay}
      className="w-14 h-14 rounded-full bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/30"
    >
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                </button>
                <div className="flex-1">
                  <div className="w-full h-2 bg-gray-300 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${playProgress}%` }} />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-gray-500">{Math.floor(playProgress * 0.32 / 100 * 60).toString().padStart(1, "0")}:{Math.floor(playProgress * 0.32 / 100 * 60 % 1 * 60).toString().padStart(2, "0")}</span>
                    <span className="text-xs text-gray-500">{practicalTunes.tuneMatching.duration}</span>
                  </div>
                </div>
                <Volume2 className="w-5 h-5 text-gray-500" />
              </div>
              {
      /* Waveform Visualization */
    }
              <div className="mt-4 flex items-end gap-[3px] h-16 justify-center">
                {waveformBars.map((bar, i) => <div
      key={bar.id}
      className={`w-1.5 rounded-full transition-all duration-200 ${isPlaying && i <= playProgress / 2.5 ? "bg-indigo-500" : "bg-gray-300"}`}
      style={{
        height: bar.height,
        animationDelay: bar.delay
      }}
    />)}
              </div>
            </div>

            {
      /* Notes Display */
    }
            <div>
              <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                <Disc3 className="w-4 h-4 text-indigo-500" /> Tune Notes
              </h4>
              <div className="flex gap-2 flex-wrap">
                {practicalTunes.tuneMatching.notes.map((note, i) => <div key={`${note}-${i}`} className={`w-14 h-14 rounded-xl flex items-center justify-center font-bold text-sm border-2 transition-all
                    ${isPlaying && i <= Math.floor(playProgress / (100 / practicalTunes.tuneMatching.notes.length)) ? "border-indigo-500 bg-indigo-100 text-indigo-700 scale-110 shadow-md" : "border-gray-200 bg-white text-gray-600"}`}>
                    {note}
                  </div>)}
              </div>
            </div>

            {
      /* Practice Counter */
    }
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-amber-800">Practice Attempts</p>
                  <p className="text-xs text-amber-600 mt-0.5">Minimum 10 required before exam attempt</p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold text-amber-700">{practiceCount}</span>
                  <span className="text-amber-600">/10</span>
                </div>
              </div>
              <div className="mt-2 w-full h-2 bg-amber-200 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.min(100, practiceCount / 10 * 100)}%` }} />
              </div>
            </div>

            {
      /* Alert */
    }
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700">Tunes cannot be saved or downloaded. Playback is restricted to this session only.</p>
            </div>

            <div className="flex gap-3">
              <button
      onClick={() => setPracticeCount((c) => c + 1)}
      className="flex-1 py-3 bg-indigo-100 text-indigo-700 rounded-xl font-semibold hover:bg-indigo-200 transition-colors flex items-center justify-center gap-2"
    >
                <Headphones className="w-5 h-5" /> Record Practice
              </button>
              <button
      onClick={submitStage1}
      disabled={practiceCount < 10}
      className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    >
                <Mic className="w-5 h-5" /> Attempt Exam
              </button>
            </div>
          </div>
        </div>
      </div>;
  }
  if (view === "stage2") {
    return <div className="max-w-3xl mx-auto">
        <button
      onClick={() => {
        setView("overview");
        setS2Running(false);
        if (timerInterval.current) clearInterval(timerInterval.current);
        setS2Notes([]);
        setS2Timer(120);
      }}
      className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4 text-sm transition-colors"
    >
          <ChevronRight className="w-4 h-4 rotate-180" /> Back to Stages
        </button>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                <Waves className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Stage 2: Sight Reading</h2>
                <p className="text-purple-200 text-sm">Reproduce the random tune within the time limit</p>
              </div>
            </div>
            <div className={`px-4 py-2 rounded-xl font-mono text-lg font-bold ${s2Timer < 30 ? "bg-red-500/30 text-red-100" : "bg-white/15"}`}>
              <Clock className="w-4 h-4 inline mr-2" />
              {formatTime(s2Timer)}
            </div>
          </div>

          <div className="p-6 space-y-6">
            {
      /* Random Tune */
    }
            <div className="p-4 rounded-xl bg-purple-50 border border-purple-200">
              <h4 className="font-bold text-purple-800 mb-2">🎵 {practicalTunes.sightReading.title}</h4>
              <p className="text-sm text-purple-600">Tempo: {practicalTunes.sightReading.tempo} BPM · Accuracy Threshold: {practicalTunes.sightReading.accuracyThreshold}%</p>
              <div className="flex gap-2 mt-3 flex-wrap">
                {practicalTunes.sightReading.notes.map((note, i) => <span key={`${note}-${i}`} className="px-3 py-1.5 rounded-lg bg-purple-100 text-purple-700 text-sm font-mono font-bold border border-purple-200">
                    {note}
                  </span>)}
              </div>
            </div>

            {
      /* Play the tune */
    }
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center gap-4">
              <button
      onClick={togglePlay}
      className="w-12 h-12 rounded-full bg-purple-600 text-white flex items-center justify-center hover:bg-purple-700 transition-colors shadow-lg"
    >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-700">Listen to the tune</p>
                <div className="w-full h-1.5 bg-gray-300 rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-purple-600 rounded-full transition-all" style={{ width: `${playProgress}%` }} />
                </div>
              </div>
            </div>

            {
      /* Piano Interface */
    }
            <div>
              <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                <Music className="w-4 h-4 text-purple-500" /> Piano Interface
              </h4>
              {!s2Running ? <button
      onClick={() => setS2Running(true)}
      className="w-full py-3 bg-purple-100 text-purple-700 rounded-xl font-semibold hover:bg-purple-200 transition-colors mb-3"
    >
                  Start Recording
                </button> : <div className="mb-3 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-sm font-medium text-red-600">Recording...</span>
                </div>}
              <div className="flex gap-1 justify-center">
                {pianoKeys.map((key) => {
      const isBlack = blackKeys.has(key);
      return <button
        key={key}
        onClick={() => s2Running && addNote(key)}
        disabled={!s2Running}
        className={`rounded-lg font-mono text-xs font-bold transition-all active:scale-95 disabled:opacity-40
                        ${isBlack ? "w-10 h-20 bg-gray-800 text-white hover:bg-gray-700 shadow-lg -mx-2 z-10 relative" : "w-12 h-28 bg-white border-2 border-gray-300 text-gray-700 hover:bg-indigo-50 hover:border-indigo-400 shadow-md"}`}
      >
                      {key}
                    </button>;
    })}
              </div>
            </div>

            {
      /* Recorded Notes */
    }
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-bold text-gray-700">Your Notes ({s2Notes.length}/10)</h4>
                <button onClick={() => setS2Notes([])} className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" /> Clear
                </button>
              </div>
              <div className="flex gap-2 flex-wrap min-h-[40px]">
                {s2Notes.length === 0 ? <span className="text-xs text-gray-400">Play notes using the piano above...</span> : s2Notes.map((note, i) => <span key={`${note}-${i}`} className="px-3 py-1.5 rounded-lg bg-indigo-100 text-indigo-700 text-sm font-mono font-bold border border-indigo-200 animate-fade-in">
                      {note}
                    </span>)}
              </div>
            </div>

            <button
      onClick={submitStage2}
      disabled={s2Notes.length === 0}
      className="w-full py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    >
              <Target className="w-5 h-5" /> Submit Performance
            </button>
          </div>
        </div>
      </div>;
  }
  if (view === "stage3") {
    const currentAQ = practicalTunes.auralTest[auralQ];
    const typeIcon = { pitch: "\u{1F3B5}", tempo: "\u23F1\uFE0F", volume: "\u{1F50A}", duration: "\u23F3" };
    const typeLabel = { pitch: "Pitch Identification", tempo: "Tempo Recognition", volume: "Volume Detection", duration: "Duration Recognition" };
    return <div className="max-w-2xl mx-auto">
        <button
      onClick={() => {
        setView("overview");
        setAuralAnswers({});
        setAuralQ(0);
      }}
      className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4 text-sm transition-colors"
    >
          <ChevronRight className="w-4 h-4 rotate-180" /> Back to Stages
        </button>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 bg-gradient-to-r from-pink-600 to-rose-600 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                  <Ear className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Stage 3: Aural Test</h2>
                  <p className="text-pink-200 text-sm">Question {auralQ + 1} of {practicalTunes.auralTest.length}</p>
                </div>
              </div>
              <span className="px-3 py-1.5 bg-white/15 rounded-xl text-sm font-mono font-bold">
                {auralQ + 1}/{practicalTunes.auralTest.length}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {
      /* Audio Player */
    }
            <div className="p-4 bg-pink-50 rounded-xl border border-pink-200 flex items-center gap-4">
              <button
      onClick={togglePlay}
      className="w-12 h-12 rounded-full bg-pink-600 text-white flex items-center justify-center hover:bg-pink-700 transition-colors shadow-lg"
    >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <div className="flex-1">
                <p className="text-sm font-medium text-pink-800">
                  {typeIcon[currentAQ.type]} {typeLabel[currentAQ.type]}
                </p>
                <div className="w-full h-1.5 bg-pink-200 rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-pink-600 rounded-full transition-all" style={{ width: `${playProgress}%` }} />
                </div>
              </div>
            </div>

            {
      /* Question */
    }
            <div>
              <p className="text-lg font-semibold text-gray-800 mb-4">{currentAQ.question}</p>
              <div className="space-y-3">
                {currentAQ.options.map((opt, i) => <button
      key={`${currentAQ.id}-${opt}`}
      onClick={() => setAuralAnswers({ ...auralAnswers, [currentAQ.id]: i })}
      className={`w-full p-4 rounded-xl border-2 text-left transition-all flex items-center gap-3
                      ${auralAnswers[currentAQ.id] === i ? "border-pink-500 bg-pink-50 shadow-md" : "border-gray-200 hover:border-pink-300"}`}
    >
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0
                      ${auralAnswers[currentAQ.id] === i ? "bg-pink-600 text-white" : "bg-gray-100 text-gray-500"}`}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="text-sm text-gray-700">{opt}</span>
                  </button>)}
              </div>
            </div>

            {
      /* Navigation */
    }
            <div className="flex items-center justify-between pt-2">
              <button
      onClick={() => setAuralQ(Math.max(0, auralQ - 1))}
      disabled={auralQ === 0}
      className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl disabled:opacity-30 transition-colors"
    >
                Previous
              </button>
              {
      /* Progress dots */
    }
              <div className="flex gap-2">
                {practicalTunes.auralTest.map((question, i) => <button
      key={question.id}
      onClick={() => setAuralQ(i)}
      className={`w-3 h-3 rounded-full transition-all
                      ${i === auralQ ? "bg-pink-600 scale-125" : auralAnswers[question.id] !== void 0 ? "bg-pink-400" : "bg-gray-300"}`}
    />)}
              </div>
              {auralQ < practicalTunes.auralTest.length - 1 ? <button
      onClick={() => setAuralQ(auralQ + 1)}
      className="px-4 py-2 text-sm font-medium bg-pink-600 text-white rounded-xl hover:bg-pink-700 transition-colors flex items-center gap-1"
    >
                  Next <ArrowRight className="w-4 h-4" />
                </button> : <button
      onClick={submitStage3}
      className="px-4 py-2 text-sm font-medium bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-1"
    >
                  Submit <CheckCircle2 className="w-4 h-4" />
                </button>}
            </div>
          </div>
        </div>
      </div>;
  }
  return <div className="max-w-5xl mx-auto space-y-6">
      <div className="text-center mb-2">
        <h1 className="text-3xl font-bold text-gray-800">Practical Examination</h1>
        <p className="text-gray-500 mt-1">Complete all three stages to pass the practical assessment</p>
      </div>

      {
    /* Instrument Badge */
  }
      <div className="flex justify-center">
        <div className="px-4 py-2 bg-indigo-50 rounded-full border border-indigo-200 flex items-center gap-2">
          <span className="text-lg">🎹</span>
          <span className="text-sm font-semibold text-indigo-700">Piano Interface Active</span>
        </div>
      </div>

      {
    /* Progress Overview */
  }
      <div className="grid grid-cols-3 gap-4">
        {stages.map((stage) => {
    const isCompleted = stage.status === "Completed";
    const isInProgress = stage.status === "In Progress";
    const isLocked = stage.status === "Locked";
    return <div key={stage.id} className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-all hover:shadow-md
              ${isCompleted ? "border-emerald-200" : isInProgress ? stage.borderColor : "border-gray-200 opacity-70"}`}>
              <div className={`p-5 bg-gradient-to-r ${isCompleted ? "from-emerald-500 to-emerald-600" : isLocked ? "from-gray-400 to-gray-500" : stage.color} text-white`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                      {isLocked ? <Lock className="w-5 h-5" /> : <stage.icon className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-xs text-white/70">Stage {stage.number}</p>
                      <h3 className="font-bold">{stage.name}</h3>
                    </div>
                  </div>
                  {isCompleted && <CheckCircle2 className="w-6 h-6 text-white/80" />}
                </div>
              </div>
              <div className="p-5">
                <p className="text-xs text-gray-500 mb-4 leading-relaxed">{stage.description}</p>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Status</span>
                    <span className={`font-semibold ${isCompleted ? "text-emerald-600" : isInProgress ? "text-amber-600" : "text-gray-400"}`}>{stage.status}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Attempts</span>
                    <span className="font-semibold text-gray-700">{stage.attempts}</span>
                  </div>
                  {stage.score !== null && stage.score > 0 && <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Best Score</span>
                      <span className="font-bold text-emerald-600">{stage.score}%</span>
                    </div>}
                </div>

                <button
      onClick={() => !isLocked && setView(stage.id)}
      disabled={isLocked}
      className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2
                    ${isLocked ? "bg-gray-100 text-gray-400 cursor-not-allowed" : isCompleted ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}
    >
                  {isLocked ? <><Lock className="w-4 h-4" /> Locked</> : isCompleted ? <><RotateCcw className="w-4 h-4" /> Retry</> : <><ArrowRight className="w-4 h-4" /> Start</>}
                </button>
              </div>
            </div>;
  })}
      </div>

      {
    /* Stage Flow */
  }
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-600" /> Stage Progression Flow
        </h3>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {stages.map((stage, i) => <React.Fragment key={stage.id}>
              <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border ${stage.status === "Completed" ? "bg-emerald-50 border-emerald-200" : stage.status === "In Progress" ? "bg-indigo-50 border-indigo-200" : "bg-gray-50 border-gray-200"}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${stage.status === "Completed" ? "bg-emerald-500 text-white" : stage.status === "In Progress" ? "bg-indigo-500 text-white" : "bg-gray-300 text-gray-500"}`}>
                  {stage.status === "Completed" ? "\u2713" : stage.number}
                </div>
                <span className="text-sm font-medium text-gray-700">{stage.name}</span>
              </div>
              {i < stages.length - 1 && <ArrowRight className={`w-5 h-5 flex-shrink-0 ${stages[i + 1].status !== "Locked" ? "text-indigo-400" : "text-gray-300"}`} />}
            </React.Fragment>)}
        </div>
      </div>

      {
    /* Exam Cycle Info */
  }
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Award className="w-5 h-5 text-indigo-600" /> Sight Reading MCQ by Cycle
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
    { cycle: "Monthly", status: "Completed", questions: 5 },
    { cycle: "Quarterly", status: "Available", questions: 10 },
    { cycle: "Half-Yearly", status: "Locked", questions: 15 },
    { cycle: "Yearly", status: "Locked", questions: 20 }
  ].map((item) => <div key={item.cycle} className={`p-4 rounded-xl border text-center ${item.status === "Completed" ? "bg-emerald-50 border-emerald-200" : item.status === "Available" ? "bg-indigo-50 border-indigo-200" : "bg-gray-50 border-gray-200 opacity-60"}`}>
              <p className="text-sm font-bold text-gray-800">{item.cycle}</p>
              <p className="text-xs text-gray-500 mt-1">{item.questions} questions</p>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium mt-2 inline-block ${item.status === "Completed" ? "bg-emerald-100 text-emerald-700" : item.status === "Available" ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-400"}`}>{item.status}</span>
            </div>)}
        </div>
      </div>
    </div>;
};
export {
  PracticalExam
};







// Abhishek 

