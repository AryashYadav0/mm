const DESCRIPTIVE_MIN_LENGTH = 20;
const DEFAULT_DRAG_DROP_TOLERANCE = 0.08;

const areArraysEqual = (left, right) =>
  Array.isArray(left) &&
  Array.isArray(right) &&
  left.length === right.length &&
  left.every((value, index) => value === right[index]);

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

  return { x: scalarX, y: 0.5 };
};

const getCorrectDropPoint = (question) => {
  if (question?.correctDropPoint && typeof question.correctDropPoint === "object") {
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

const isAnswerProvided = (answer) => {
  if (Array.isArray(answer)) {
    return answer.length > 0;
  }

  if (typeof answer === "number") {
    return true;
  }

  if (typeof answer === "string") {
    return answer.trim().length > 0;
  }

  if (answer && typeof answer === "object" && !Array.isArray(answer)) {
    return getAnswerDropPoint(answer) !== null;
  }

  return false;
};

const isAnswerCorrect = (question, answer) => {
  if (!question) {
    return false;
  }

  switch (question.type) {
    case "mcq":
      return Number(answer) === Number(question.correct);
    case "drag-drop":
      {
        const answerPoint = getAnswerDropPoint(answer);
        const correctPoint = getCorrectDropPoint(question);
        if (answerPoint && correctPoint) {
          const tolerance = getDragDropTolerance(question);
          const distance = Math.hypot(
            answerPoint.x - correctPoint.x,
            answerPoint.y - correctPoint.y,
          );
          return distance <= tolerance;
        }
      }
      if (question.correctDropZoneId !== undefined && question.correctDropZoneId !== null) {
        return String(answer || "") === String(question.correctDropZoneId);
      }
      return areArraysEqual(answer, question.correctOrder);
    case "descriptive":
      return typeof answer === "string" && answer.trim().length >= DESCRIPTIVE_MIN_LENGTH;
    default:
      return false;
  }
};

export { DESCRIPTIVE_MIN_LENGTH, isAnswerCorrect, isAnswerProvided };
