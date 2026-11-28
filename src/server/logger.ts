import "server-only";

type Level = "debug" | "info" | "warn" | "error";
const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

const threshold = (): number => ORDER[(process.env.LOG_LEVEL as Level) ?? "info"] ?? ORDER.info;
const pretty = process.env.NODE_ENV !== "production";

function serializeError(err: unknown) {
  if (err instanceof Error) return { name: err.name, message: err.message, stack: err.stack };
  return err;
}

function write(level: Level, msg: string, fields?: Record<string, unknown>) {
  if (ORDER[level] < threshold()) return;
  const data = fields
    ? Object.fromEntries(
        Object.entries(fields).map(([k, v]) => [k, k === "err" ? serializeError(v) : v]),
      )
    : undefined;
  const out = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  if (pretty) {
    out(`[${level}] ${msg}`, data ?? "");
  } else {
    // One JSON object per line — ingestible by Vercel, Datadog, Loki, CloudWatch…
    out(JSON.stringify({ level, time: new Date().toISOString(), msg, ...data }));
  }
}

export const logger = {
  debug: (msg: string, fields?: Record<string, unknown>) => write("debug", msg, fields),
  info: (msg: string, fields?: Record<string, unknown>) => write("info", msg, fields),
  warn: (msg: string, fields?: Record<string, unknown>) => write("warn", msg, fields),
  error: (msg: string, fields?: Record<string, unknown>) => write("error", msg, fields),
};
