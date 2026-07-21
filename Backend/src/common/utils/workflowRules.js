const normalizeStatus = (status) => String(status || "").trim().toLowerCase();

const canAttemptPracticalStage = (stage, progressMap = {}) => {
  if (stage === "stage1") {
    return { allowed: true, reason: null };
  }

  if (stage === "stage2") {
    const stage1Status = normalizeStatus(progressMap.stage1?.status);
    if (stage1Status === "completed") {
      return { allowed: true, reason: null };
    }
    return {
      allowed: false,
      reason: "Stage 2 is locked until Stage 1 is completed.",
    };
  }

  if (stage === "stage3") {
    const stage2Status = normalizeStatus(progressMap.stage2?.status);
    if (stage2Status === "completed") {
      return { allowed: true, reason: null };
    }
    return {
      allowed: false,
      reason: "Stage 3 is locked until Stage 2 is completed.",
    };
  }

  return { allowed: false, reason: "Invalid practical stage." };
};

export { canAttemptPracticalStage };
