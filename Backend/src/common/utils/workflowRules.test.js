import { describe, expect, it } from "vitest";
import { canAttemptPracticalStage } from "./workflowRules.js";

describe("canAttemptPracticalStage", () => {
  it("allows stage1 always", () => {
    const result = canAttemptPracticalStage("stage1", {});
    expect(result).toEqual({ allowed: true, reason: null });
  });

  it("blocks stage2 until stage1 completed", () => {
    const blocked = canAttemptPracticalStage("stage2", {
      stage1: { status: "In Progress" },
    });
    expect(blocked.allowed).toBe(false);

    const allowed = canAttemptPracticalStage("stage2", {
      stage1: { status: "Completed" },
    });
    expect(allowed.allowed).toBe(true);
  });

  it("blocks stage3 until stage2 completed", () => {
    const blocked = canAttemptPracticalStage("stage3", {
      stage2: { status: "Locked" },
    });
    expect(blocked.allowed).toBe(false);

    const allowed = canAttemptPracticalStage("stage3", {
      stage2: { status: "Completed" },
    });
    expect(allowed.allowed).toBe(true);
  });
});
