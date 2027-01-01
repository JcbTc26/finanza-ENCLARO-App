/*
 * Data migrations, shared by the stored database and by old backups. Forward
 * only, one pure step per version, validated before anything is written: a
 * failure leaves the original untouched.
 */
import { datasetSchema, SCHEMA_VERSION, type Dataset } from './model';

/** `steps[n]` turns version n + 1 into version n + 2. Version 1 is the first. */
export type Step = (data: Record<string, unknown>) => Record<string, unknown>;
const steps: Step[] = [];

export type DataProblem = 'newer' | 'invalid';
export class DataError extends Error {
  constructor(readonly problem: DataProblem) {
    super(problem);
  }
}

export function upgrade(
  raw: unknown,
  list: Step[] = steps,
  target: number = SCHEMA_VERSION,
): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null) throw new DataError('invalid');
  let data = structuredClone(raw) as Record<string, unknown>;
  const from = data.schemaVersion;
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1) {
    throw new DataError('invalid');
  }
  if (from > target) throw new DataError('newer');
  for (let version = from; version < target; version++) {
    const next = list[version - 1];
    if (!next) throw new DataError('invalid');
    data = { ...next(data), schemaVersion: version + 1 };
  }
  return data;
}

/** The only way stored or imported data enters the application. */
export function readDataset(raw: unknown): Dataset {
  const parsed = datasetSchema.safeParse(upgrade(raw));
  if (!parsed.success) throw new DataError('invalid');
  return parsed.data;
}
