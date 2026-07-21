const normalizeCategory = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const isEligibleAbsenceCategory = (category) => {
  const normalized = normalizeCategory(category);
  return normalized === "individual" || normalized === "coaching";
};

const computeHalfAdjustment = (originalFee) => Math.round(Number(originalFee || 0) * 0.5);

const isValidHalfAdjustment = (originalFee, adjustedFee) => {
  const expected = computeHalfAdjustment(originalFee);
  return Math.abs(expected - Number(adjustedFee || 0)) <= 1;
};

const nextApprovalStatus = (currentStatus, decision) => {
  const normalizedCurrent = String(currentStatus || "").toUpperCase();
  const normalizedDecision = String(decision || "").toLowerCase();

  if (normalizedCurrent !== "PENDING") {
    return normalizedCurrent;
  }

  if (normalizedDecision === "approve") return "APPROVED";
  if (normalizedDecision === "reject") return "REJECTED";

  return normalizedCurrent;
};

export {
  computeHalfAdjustment,
  isEligibleAbsenceCategory,
  isValidHalfAdjustment,
  nextApprovalStatus,
};
