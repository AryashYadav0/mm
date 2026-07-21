import { describe, expect, it } from "vitest";
import { scorePracticalStage, scoreWrittenExam } from "./scoring.js";

describe("scoreWrittenExam", () => {
  it("scores MCQ, drag-drop, and descriptive answers with pass threshold", () => {
    const questions = [
      { id: "q1", type: "mcq", correct: 1, section: "A" },
      { id: "q2", type: "drag-drop", correctOrder: ["A", "B"], section: "A" },
      { id: "q3", type: "descriptive", section: "B" },
      { id: "q4", type: "mcq", correct: 0, section: "B" },
      { id: "q5", type: "mcq", correct: 2, section: "B" },
    ];

    const result = scoreWrittenExam(questions, {
      q1: 1,
      q2: ["A", "B"],
      q3: "This descriptive answer is long enough.",
      q4: 1,
      q5: 0,
    });

    expect(result.correct).toBe(3);
    expect(result.total).toBe(5);
    expect(result.percentage).toBe(60);
    expect(result.passed).toBe(true);
    expect(result.sectionScores.A).toEqual({ correct: 2, total: 2 });
    expect(result.sectionScores.B).toEqual({ correct: 1, total: 3 });
  });

  it("fails when below threshold", () => {
    const result = scoreWrittenExam(
      [
        { id: "q1", type: "mcq", correct: 1 },
        { id: "q2", type: "mcq", correct: 2 },
      ],
      { q1: 0, q2: 2 },
    );

    expect(result.correct).toBe(1);
    expect(result.percentage).toBe(50);
    expect(result.passed).toBe(false);
  });
});

describe("scorePracticalStage", () => {
  const canonicalData = {
    sightReading: {
      notes: ["D4", "F#4", "A4", "D5"],
    },
    auralTest: [
      { id: 1, correct: 2 },
      { id: 2, correct: 1 },
      { id: 3, correct: 0 },
    ],
  };

  it("scores stage1 with practice-count model", () => {
    const result = scorePracticalStage("stage1", { practiceCount: 5 }, canonicalData);
    expect(result.score).toBe(80);
    expect(result.passed).toBe(true);
  });

  it("scores stage2 with note matching accuracy", () => {
    const result = scorePracticalStage(
      "stage2",
      { notes: ["D4", "F#4", "A4", "C5"] },
      canonicalData,
    );
    expect(result.score).toBe(80);
    expect(result.passed).toBe(true);
  });

  it("scores stage3 with percentage correctness", () => {
    const result = scorePracticalStage(
      "stage3",
      { answers: { 1: 2, 2: 1, 3: 1 } },
      canonicalData,
    );
    expect(result.score).toBe(67);
    expect(result.passed).toBe(true);
  });
});
