import { learnerSummary, levelDistribution, rankCompetition, type LearnerSummary } from "./analytics";
import { DEFAULT_BANDS, gradeScore, type GradeBandDef, type GradeResult } from "./grading";

export const GRADED = "graded";
export const ABSENT = "absent";
export const MISSING = "missing";
export type CellState = typeof GRADED | typeof ABSENT | typeof MISSING;

export interface LearnerInfo { id: number; admissionNo: string; name: string; assessmentNo?: string; }
export interface PaperSpec { code: string; maxScore: number; countsForTotal?: boolean; weight?: number; }
export interface Cell { state: CellState; result?: GradeResult | null; raw?: number | null; }
export interface SheetRow { learner: LearnerInfo; cells: Record<string, Cell>; summary: LearnerSummary; complete: boolean; rank?: number | null; }

export function buildClassSheet(args: {
  learners: LearnerInfo[];
  papers: PaperSpec[];
  scores: Record<string, number | null | undefined>; // key `${learnerId}:${paperCode}`
  bands?: GradeBandDef[];
  withRank?: boolean;
  useWeights?: boolean;
}): SheetRow[] {
  const { learners, papers, scores, bands = DEFAULT_BANDS, withRank = false, useWeights = false } = args;
  const weightMap = useWeights ? Object.fromEntries(papers.map((p) => [p.code, Number(p.weight ?? 1)])) : undefined;
  const rows: SheetRow[] = learners.map((learner) => {
    const cells: Record<string, Cell> = {};
    const counted: Record<string, GradeResult | null> = {};
    for (const p of papers) {
      const key = `${learner.id}:${p.code}`;
      let cell: Cell;
      if (!(key in scores)) cell = { state: MISSING };
      else if (scores[key] === null) cell = { state: ABSENT, result: null, raw: null };
      else {
        const raw = Number(scores[key]);
        cell = { state: GRADED, result: gradeScore(raw, p.maxScore, bands), raw };
      }
      cells[p.code] = cell;
      if (p.countsForTotal !== false) counted[p.code] = cell.result ?? null;
    }
    const summary = learnerSummary(counted, bands, weightMap);
    const complete = Object.keys(counted).length > 0 && Object.values(counted).every((c) => c != null);
    return { learner, cells, summary, complete };
  });

  if (withRank) {
    const rankInput: Record<string, number> = {};
    for (const r of rows) if (r.complete) rankInput[String(r.learner.id)] = r.summary.totalPoints;
    const ranks = rankCompetition(rankInput);
    for (const r of rows) r.rank = ranks[String(r.learner.id)] ?? null;
  }
  return rows;
}

export function subjectDistribution(rows: SheetRow[], papers: PaperSpec[], bands: GradeBandDef[] = DEFAULT_BANDS) {
  return Object.fromEntries(papers.map((p) => [p.code, levelDistribution(rows.map((r) => r.cells[p.code]?.result), bands)]));
}
