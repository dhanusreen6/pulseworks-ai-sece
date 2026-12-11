import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import winston from "winston";

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const useFileLogging = process.env.LOG_TO_FILE !== "false";
const logDirectory = useFileLogging
  ? resolve(
      dirname(fileURLToPath(import.meta.url)),
      "..",
      "..",
      "logs"
    )
  : null;

if (logDirectory) {
  mkdirSync(logDirectory, { recursive: true });
}

const sensitiveKeyPattern =
  /password|passphrase|token|secret|api[_-]?key|authorization|cookie|credential/i;
const jwtPattern =
  /\b[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const sensitiveAssignmentPattern =
  /\b(password|passphrase|token|jwt|api[_-]?key|secret|authorization|cookie|credential)\b(\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;&]+)/gi;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sanitizeString(value) {
  let sanitized = value
    .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [REDACTED]")
    .replace(jwtPattern, "[REDACTED]")
    .replace(
      sensitiveAssignmentPattern,
      (_match, key, separator) => `${key}${separator}[REDACTED]`
    )
    .replace(
      /(\b[a-z][a-z0-9+.-]*:\/\/)[^/@\s]+@/gi,
      "$1[REDACTED]@"
    );

  for (const [name, secret] of Object.entries(process.env)) {
    if (
      sensitiveKeyPattern.test(name) ||
      /database_url|mongo_url|connection_string/i.test(name)
    ) {
      if (secret && secret.length > 3) {
        sanitized = sanitized.replace(
          new RegExp(escapeRegExp(secret), "gi"),
          "[REDACTED]"
        );
      }
    }
  }

  return sanitized;
}

function sanitizeValue(value, key, seen = new WeakSet()) {
  if (sensitiveKeyPattern.test(key)) {
    return "[REDACTED]";
  }

  if (typeof value === "string") {
    return sanitizeString(value);
  }

  if (value instanceof Error) {
    return {
      name: sanitizeString(value.name),
      message: sanitizeString(value.message),
      ...(value.stack ? { stack: sanitizeString(value.stack) } : {}),
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, "", seen));
  }

  if (value && typeof value === "object") {
    if (seen.has(value)) {
      return "[Circular]";
    }

    seen.add(value);
    return Object.fromEntries(
      Object.entries(value).map(([childKey, childValue]) => [
        childKey,
        sanitizeValue(childValue, childKey, seen),
      ])
    );
  }

  return value;
}

const redactSensitive = winston.format((info) => {
  for (const key of Object.keys(info)) {
    info[key] = sanitizeValue(info[key], key);
  }

  return info;
});

const logFormat = winston.format.combine(
  winston.format.errors({ stack: true }),
  winston.format.timestamp(),
  redactSensitive(),
  winston.format.printf(({ timestamp, level, message, ...metadata }) => {
    const details = Object.keys(metadata).length
      ? ` ${JSON.stringify(metadata)}`
      : "";
    return `${timestamp} [${level}]: ${message}${details}`;
  })
);

const combinedLog = logDirectory
  ? resolve(logDirectory, "combined.log")
  : null;
const errorLog = logDirectory
  ? resolve(logDirectory, "error.log")
  : null;

const transports = [new winston.transports.Console()];
const exceptionHandlers = [new winston.transports.Console()];
const rejectionHandlers = [new winston.transports.Console()];

if (combinedLog && errorLog) {
  transports.push(
    new winston.transports.File({ filename: combinedLog }),
    new winston.transports.File({ filename: errorLog, level: "error" })
  );
  exceptionHandlers.push(new winston.transports.File({ filename: errorLog }));
  rejectionHandlers.push(new winston.transports.File({ filename: errorLog }));
}

const logger = winston.createLogger({
  levels,
  level: process.env.LOG_LEVEL || "debug",
  format: logFormat,
  transports,
  exceptionHandlers,
  rejectionHandlers,
  exitOnError: true,
});

export default logger;
