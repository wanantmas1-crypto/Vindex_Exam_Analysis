import { DEFAULT_BANDS, type GradeBandDef, type GradeResult } from "./grading";

export interface LearnerSummary {
  subjectsGraded: number;
  totalPoints: number;
  maxPoints: number;
  levelCounts: Record<string, number>;
}

export function learnerSummary(
  results: Record<string, GradeResult | null | undefined>,
  bands: GradeBandDef[] = DEFAULT_BANDS,
  weights?: Record<string, number>,
): LearnerSummary {
  const top = Math.max(...bands.map((b) => b.points));
  const counts: Record<string, number> = Object.fromEntries(bands.map((b) => [b.code, 0]));
  let total = 0;
  let maxPts = 0;
  let graded = 0;
  for (const [code, res] of Object.entries(results)) {
    if (!res) continue;
    graded += 1;
    const w = weights ? Number(weights[code] ?? 1) : 1;
    total += res.points * w;
    maxPts += top * w;
    counts[res.code] = (counts[res.code] ?? 0) + 1;
  }
  return { subjectsGraded: graded, totalPoints: Math.round(total), maxPoints: Math.round(maxPts), levelCounts: counts };
}

export function levelDistribution(
  results: Array<GradeResult | null | undefined>,
  bands: GradeBandDef[] = DEFAULT_BANDS,
): Record<string, number> {
  const dist: Record<string, number> = Object.fromEntries(bands.map((b) => [b.code, 0]));
  for (const res of results) {
    if (res) dist[res.code] = (dist[res.code] ?? 0) + 1;
  }
  return dist;
}

export function rankCompetition<T extends string | number>(values: Record<T, number>): Record<T, number> {
  const ordered = Object.entries(values).sort((a, b) => Number(b[1]) - Number(a[1])) as Array<[T, number]>;
  const ranks = {} as Record<T, number>;
  let prevValue: number | null = null;
  let prevRank = 0;
  ordered.forEach(([key, value], idx) => {
    const pos = idx + 1;
    if (value !== prevValue) {
      prevRank = pos;
      prevValue = value;
    }
    ranks[key] = prevRank;
  });
  return ranks;
}

export function movement(previousPoints?: number | null, currentPoints?: number | null) {
  if (previousPoints == null || currentPoints == null) return { direction: "n/a" as const, delta: null as number | null };
  const delta = currentPoints - previousPoints;
  return { direction: delta > 0 ? "up" as const : delta < 0 ? "down" as const : "same" as const, delta };
}

export function needsSupport(results: Record<string, GradeResult | null | undefined>, thresholdPoints = 4): string[] {
  return Object.entries(results)
    .filter(([, res]) => res != null && res.points <= thresholdPoints)
    .map(([area]) => area);
}
