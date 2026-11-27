export interface GradeBandDef {
  code: string;
  label: string;
  minPct: number;
  maxPct: number;
  points: number;
  descriptor: string;
}

export interface GradeResult {
  percentage: number;
  roundedPct: number;
  band: GradeBandDef;
  code: string;
  points: number;
}

export class GradingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GradingError";
  }
}

export const DEFAULT_BANDS: GradeBandDef[] = [
  { code: "EE1", label: "Exceeding Expectations 1", minPct: 90, maxPct: 100, points: 8, descriptor: "Exceptional" },
  { code: "EE2", label: "Exceeding Expectations 2", minPct: 75, maxPct: 89, points: 7, descriptor: "Very Good" },
  { code: "ME1", label: "Meeting Expectations 1", minPct: 58, maxPct: 74, points: 6, descriptor: "Good" },
  { code: "ME2", label: "Meeting Expectations 2", minPct: 41, maxPct: 57, points: 5, descriptor: "Fair" },
  { code: "AE1", label: "Approaching Expectations 1", minPct: 31, maxPct: 40, points: 4, descriptor: "Needs Improvement" },
  { code: "AE2", label: "Approaching Expectations 2", minPct: 21, maxPct: 30, points: 3, descriptor: "Below Average" },
  { code: "BE1", label: "Below Expectations 1", minPct: 11, maxPct: 20, points: 2, descriptor: "Well Below Average" },
  { code: "BE2", label: "Below Expectations 2", minPct: 0, maxPct: 10, points: 1, descriptor: "Minimal" },
];

function toNumber(value: number | string): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) throw new GradingError(`Not a number: ${value}`);
  return n;
}

export function toPercentage(score: number | string, maxScore: number | string): number {
  const s = toNumber(score);
  const m = toNumber(maxScore);
  if (m <= 0) throw new GradingError("max_score must be greater than zero");
  if (s < 0) throw new GradingError("score cannot be negative");
  if (s > m) throw new GradingError(`score ${s} is above the maximum ${m}`);
  return (s / m) * 100;
}

export function roundPct(pct: number): number {
  // Round half up to whole percent.
  return Math.floor(pct + 0.5 + Number.EPSILON * Math.sign(pct));
}

export function validateBands(bands: GradeBandDef[]): void {
  if (!bands.length) throw new GradingError("No grade bands supplied");
  const ordered = [...bands].sort((a, b) => a.minPct - b.minPct);
  if (ordered[0].minPct !== 0) throw new GradingError("Lowest band must start at 0");
  if (ordered[ordered.length - 1].maxPct !== 100) throw new GradingError("Highest band must end at 100");
  for (const b of ordered) {
    if (b.minPct > b.maxPct) throw new GradingError(`Band ${b.code} has min above max`);
  }
  for (let i = 0; i < ordered.length - 1; i++) {
    const lower = ordered[i];
    const upper = ordered[i + 1];
    if (upper.minPct !== lower.maxPct + 1) {
      throw new GradingError(`Gap or overlap between ${lower.code} and ${upper.code}`);
    }
  }
}

export function findBand(pctWhole: number, bands: GradeBandDef[] = DEFAULT_BANDS): GradeBandDef {
  const band = bands.find((b) => pctWhole >= b.minPct && pctWhole <= b.maxPct);
  if (!band) throw new GradingError(`No band for ${pctWhole}%`);
  return band;
}

export function gradePercentage(pct: number | string, bands: GradeBandDef[] = DEFAULT_BANDS): GradeResult {
  const p = toNumber(pct);
  if (p < 0 || p > 100) throw new GradingError(`Percentage out of range: ${p}`);
  const rounded = roundPct(p);
  const band = findBand(rounded, bands);
  return { percentage: p, roundedPct: rounded, band, code: band.code, points: band.points };
}

export function gradeScore(
  score: number | string | null | undefined,
  maxScore: number | string,
  bands: GradeBandDef[] = DEFAULT_BANDS,
): GradeResult | null {
  if (score === null || score === undefined || score === "") return null;
  return gradePercentage(toPercentage(score, maxScore), bands);
}
