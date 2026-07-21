const levels = {
  error: 0,
  warn: 1,
  info: 2,
};

const activeLevel = process.env.NODE_ENV === "development" ? "warn" : "info";

const shouldLog = (level) => levels[level] <= levels[activeLevel];

const logger = {
  info: (message, meta = {}) => {
    if (shouldLog("info")) {
      console.info(JSON.stringify({ level: "info", message, ...meta }));
    }
  },
  warn: (message, meta = {}) => {
    if (shouldLog("warn")) {
      console.warn(JSON.stringify({ level: "warn", message, ...meta }));
    }
  },
  error: (message, meta = {}) => {
    console.error(JSON.stringify({ level: "error", message, ...meta }));
  },
};

export { logger };
