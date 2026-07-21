import { describe, expect, it } from "vitest";
import {
  computeHalfAdjustment,
  isEligibleAbsenceCategory,
  isValidHalfAdjustment,
  nextApprovalStatus,
} from "./billingRules.js";

describe("billing rules", () => {
  it("allows only individual/coaching for absence adjustment", () => {
    expect(isEligibleAbsenceCategory("Individual")).toBe(true);
    expect(isEligibleAbsenceCategory("coaching")).toBe(true);
    expect(isEligibleAbsenceCategory("School")).toBe(false);
  });

  it("computes and validates 50% adjustment", () => {
    expect(computeHalfAdjustment(999)).toBe(500);
    expect(isValidHalfAdjustment(1000, 500)).toBe(true);
    expect(isValidHalfAdjustment(1000, 450)).toBe(false);
  });

  it("transitions approvals from pending only", () => {
    expect(nextApprovalStatus("PENDING", "approve")).toBe("APPROVED");
    expect(nextApprovalStatus("PENDING", "reject")).toBe("REJECTED");
    expect(nextApprovalStatus("APPROVED", "reject")).toBe("APPROVED");
  });
});
