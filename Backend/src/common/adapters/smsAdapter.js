import { uploadJson } from "./storageAdapter.js";
import { env } from "../config/env.js";

const sendSms = async ({ to, message }) => {
  if (env.SMS_PROVIDER && env.SMS_API_KEY && env.SMS_SENDER) {
    return {
      mode: "provider",
      provider: env.SMS_PROVIDER,
      to,
      status: "queued",
    };
  }

  const storedPath = await uploadJson(
    `sms/${Date.now()}-${to.replace(/[^a-zA-Z0-9]/g, "_")}.json`,
    { to, message, mode: "fallback" },
  );

  return {
    mode: "fallback",
    storedPath,
  };
};

export { sendSms };
