const DESCRIPTIVE_MIN_LENGTH = 20;
const WRITTEN_PASS_PERCENTAGE = 60;

const arraysEqual = (left, right) =>
  Array.isArray(left) &&
  Array.isArray(right) &&
  left.length === right.length &&
  left.every((value, index) => value === right[index]);

const scoreWrittenExam = (questions, answersByQuestionId) => {
  let correct = 0;
  let total = 0;
  const sectionScores = {};

  for (const question of questions) {
    total += 1;
    const sectionKey = question.section || "General";
    if (!sectionScores[sectionKey]) {
      sectionScores[sectionKey] = { correct: 0, total: 0 };
    }
    sectionScores[sectionKey].total += 1;

    const submittedAnswer = answersByQuestionId[question.id];
    let isCorrect = false;

    if (question.type === "mcq") {
      isCorrect = Number(submittedAnswer) === Number(question.correct);
    } else if (question.type === "drag-drop") {
      isCorrect = arraysEqual(submittedAnswer, question.correctOrder);
    } else if (question.type === "descriptive") {
      isCorrect =
        typeof submittedAnswer === "string" &&
        submittedAnswer.trim().length >= DESCRIPTIVE_MIN_LENGTH;
    }

    if (isCorrect) {
      correct += 1;
      sectionScores[sectionKey].correct += 1;
    }
  }

  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;

  return {
    correct,
    total,
    percentage,
    passed: percentage >= WRITTEN_PASS_PERCENTAGE,
    sectionScores,
  };
};

const scorePracticalStage = (stage, payload = {}, canonicalData = {}) => {
  if (stage === "stage1") {
    const practiceCount = Number(payload.practiceCount || 0);
    const score = Math.min(100, Math.max(60, 60 + practiceCount * 4));
    return { score, passed: score >= 75 };
  }

  if (stage === "stage2") {
    const targetNotes = canonicalData?.sightReading?.notes || [];
    const notes = payload.notes || [];
    const matched = notes.reduce((count, note, index) => {
      if (note === targetNotes[index]) {
        return count + 1;
      }
      return count;
    }, 0);
    const accuracyScore = targetNotes.length > 0 ? (matched / targetNotes.length) * 80 : 0;
    const completionBonus =
      targetNotes.length > 0 ? Math.min(1, notes.length / targetNotes.length) * 20 : 0;
    const score = Math.round(accuracyScore + completionBonus);
    return { score, passed: score >= 75 };
  }

  if (stage === "stage3") {
    const questions = canonicalData?.auralTest || [];
    const answers = payload.answers || {};
    const correctCount = questions.filter(
      (question) => Number(answers[question.id]) === Number(question.correct),
    ).length;
    const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
    return { score, passed: score >= 60 };
  }

  return { score: 0, passed: false };
};

export { DESCRIPTIVE_MIN_LENGTH, WRITTEN_PASS_PERCENTAGE, scorePracticalStage, scoreWrittenExam };
