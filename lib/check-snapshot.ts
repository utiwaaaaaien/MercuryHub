import type { CheckResult, CheckState } from "./check-types";

const states: ReadonlySet<unknown> = new Set<CheckState>(["reachable", "restricted", "failed", "error", "review"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isResult(value: unknown, id: string): value is CheckResult {
  return isRecord(value) &&
    value.id === id &&
    states.has(value.state) &&
    isTimestamp(value.checkedAt) &&
    typeof value.reason === "string" &&
    typeof value.location === "string" &&
    typeof value.finalUrl === "string" &&
    typeof value.durationMs === "number" && Number.isFinite(value.durationMs) && value.durationMs >= 0 &&
    (value.statusCode === undefined ||
      (typeof value.statusCode === "number" && Number.isInteger(value.statusCode) && value.statusCode >= 100 && value.statusCode <= 599));
}

export function parseCheckSnapshot(value: unknown, siteIds: readonly string[]) {
  if (!isRecord(value) || !isTimestamp(value.generatedAt) || !isRecord(value.results)) {
    throw new Error("检测结果格式异常");
  }
  const results: Record<string, CheckResult> = Object.create(null);
  for (const id of siteIds) {
    const item = value.results[id];
    if (isResult(item, id)) results[id] = item;
  }
  const count = Object.keys(results).length;
  if (siteIds.length > 0 && count === 0) throw new Error("检测结果没有可用记录");
  return { generatedAt: value.generatedAt, results, missingCount: siteIds.length - count };
}
