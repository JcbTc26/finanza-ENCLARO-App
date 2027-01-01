/*
 * Changes to the data, as pure functions: each returns a new dataset and the
 * caller saves it. The current month is passed in, never read from a clock.
 */
import { addMonths, entries, entry, scheduled } from './budget';
import {
  CONSENT_VERSION,
  SCHEMA_VERSION,
  type Dataset,
  type Line,
  type MonthRecord,
  type Scope,
} from './model';

export const createDataset = (scope: Scope, now: Date): Dataset => ({
  schemaVersion: SCHEMA_VERSION,
  settings: {
    scope,
    consent: { version: CONSENT_VERSION, givenAt: now.toISOString() },
    lastBackupAt: null,
  },
  lines: [],
  records: [],
});

function put(
  records: MonthRecord[],
  lineId: string,
  month: string,
  change: (record: MonthRecord) => MonthRecord,
): MonthRecord[] {
  const old = records.find((r) => r.lineId === lineId && r.month === month);
  const next = change(old ? { ...old } : { lineId, month });
  const rest = records.filter((r) => r !== old);
  return next.planned === undefined && next.actual === undefined
    ? rest
    : [...rest, next];
}

/**
 * Adds or edits a line. Invariant: a new amount or frequency applies from the
 * current month; earlier months keep the planned figure they had. Filling in or
 * correcting a month is not a change of plan and applies to the whole line, and
 * a one-off has no history to keep.
 */
export function saveLine(data: Dataset, line: Line, month: string): Dataset {
  const old = data.lines.find((l) => l.id === line.id);
  if (!old) return { ...data, lines: [...data.lines, line] };
  let records = data.records;
  const changed =
    (old.amount !== line.amount || old.frequency !== line.frequency) &&
    old.frequency !== 'once' &&
    line.frequency !== 'once';
  for (let m = old.from; changed && m < month; m = addMonths(m, 1)) {
    const before = scheduled(old, m);
    if (before === scheduled(line, m)) continue;
    records = put(records, line.id, m, (r) =>
      r.planned === undefined ? { ...r, planned: before ?? 0 } : r,
    );
  }
  return {
    ...data,
    lines: data.lines.map((l) => (l.id === line.id ? line : l)),
    records,
  };
}

export const removeLine = (data: Dataset, lineId: string): Dataset => ({
  ...data,
  lines: data.lines.filter((l) => l.id !== lineId),
  records: data.records.filter((r) => r.lineId !== lineId),
});

/** `undefined` returns the month to the line's own figure. */
export const setPlanned = (
  data: Dataset,
  lineId: string,
  month: string,
  planned: number | null | undefined,
): Dataset => ({
  ...data,
  records: put(data.records, lineId, month, (r) => {
    if (planned === undefined) delete r.planned;
    else r.planned = planned;
    return r;
  }),
});

export const setActual = (
  data: Dataset,
  lineId: string,
  month: string,
  actual: number | undefined,
): Dataset => ({
  ...data,
  records: put(data.records, lineId, month, (r) => {
    if (actual === undefined) delete r.actual;
    else r.actual = actual;
    return r;
  }),
});

/**
 * «It went as planned»: fills the actual figure of the month's entries that
 * have none and a known plan. Figures already typed are kept.
 */
export function confirmMonth(data: Dataset, month: string): Dataset {
  return entries(data, month).reduce((next, e) => {
    const current = entry(next, e.line, month)!;
    return current.actual === undefined && current.planned !== null
      ? setActual(next, e.line.id, month, current.planned)
      : next;
  }, data);
}
