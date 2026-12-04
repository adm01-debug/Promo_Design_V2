/**
 * Logger estruturado (ADR-0007).
 *
 * Cada linha vira um JSON de uma linha com `timestamp`, `level`, `message`,
 * `requestId` e `context`. O painel de Logs do Supabase faz parse de JSON
 * automaticamente, entao `level` e `requestId` passam a ser filtraveis.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogContext {
  [key: string]: unknown;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  requestId?: string;
  context?: LogContext;
}

const CONSOLE_METHOD: Record<LogLevel, "debug" | "info" | "warn" | "error"> = {
  debug: "debug",
  info: "info",
  warn: "warn",
  error: "error",
};

/** Normaliza valores nao-JSON (Error, bigint) para que o log nunca quebre. */
export function normalizeContext(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(normalizeContext);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = normalizeContext(v);
    }
    return out;
  }
  return value;
}

/** Monta o registro de log (exportado para teste). */
export function buildLogEntry(
  level: LogLevel,
  requestId: string | undefined,
  message: string,
  context?: unknown,
): LogEntry {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
  };
  if (requestId) entry.requestId = requestId;
  if (context !== undefined) {
    const normalized = normalizeContext(context);
    entry.context =
      normalized && typeof normalized === "object" && !Array.isArray(normalized)
        ? (normalized as LogContext)
        : { value: normalized };
  }
  return entry;
}

function emit(level: LogLevel, requestId: string | undefined, message: string, context?: unknown) {
  const method = CONSOLE_METHOD[level];
  console[method](JSON.stringify(buildLogEntry(level, requestId, message, context)));
}

/** Logger vinculado a um requestId (o caso comum dentro de uma edge function). */
export function createLogger(requestId?: string) {
  return {
    debug: (message: string, context?: unknown) => emit("debug", requestId, message, context),
    info: (message: string, context?: unknown) => emit("info", requestId, message, context),
    warn: (message: string, context?: unknown) => emit("warn", requestId, message, context),
    error: (message: string, context?: unknown) => emit("error", requestId, message, context),
  };
}

export type Logger = ReturnType<typeof createLogger>;

export const logger = createLogger();
