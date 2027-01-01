/*
 * FM-04.1: recognises figures that the budget already holds before an
 * assessment copy adds them again. Pure: no storage, no clock.
 *
 * Invariants: nothing is ever merged or deleted; a probable duplicate keeps the
 * existing line unless the person chooses otherwise; each existing line stands
 * for one proposal at most, so two equal salaries are not taken for one; a line
 * copied for another source (another adult, another category) is not a match
 * for its amount; copying the same figures again changes nothing.
 * See docs/FM-01-DATA-MODEL.md, «Duplicados».
 */
import { lineId, type Proposal } from './assessment';
import { saveLine } from './dataset';
import { limits, type Dataset, type Frequency, type Line } from './model';

export type Choice = 'keep' | 'replace' | 'both';

export interface Match {
  /** `copied`: the same entry is already there, so there is nothing to choose. */
  status: 'copied' | 'probable';
  /** The existing lines it stands for; several only within one category. */
  lines: Line[];
}

const perYear: Record<Frequency, number> = {
  weekly: 52,
  fortnightly: 26,
  monthly: 12,
  quarterly: 4,
  halfYearly: 2,
  yearly: 1,
  pays14: 14,
  once: 1,
};

const normal = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/*
 * Everyday words, in both languages, that name the same thing. They only make a
 * pair worth asking about; they never decide anything on their own.
 */
const topics: Record<string, string> = {
  pay: 'ingreso ingresos nomina sueldo salario pension income salary wage wages pay',
  housing: 'vivienda alquiler comunidad housing rent',
  utilities:
    'suministros luz agua gas internet movil telefono utilities power water phone mobile',
  food: 'alimentacion comida supermercado compra food groceries',
  transport: 'transporte gasolina transport fuel',
  health: 'salud health',
  education: 'educacion colegio education school',
  insurance: 'seguro seguros insurance',
  subscriptions: 'suscripciones subscriptions',
  leisure: 'ocio leisure',
  mortgage: 'hipoteca mortgage',
  loan: 'prestamo loan',
  card: 'tarjeta card',
};
const topicOf = new Map(
  Object.entries(topics).flatMap(([topic, words]) =>
    words.split(' ').map((word) => [word, topic] as const),
  ),
);
const topicsIn = (text: string) =>
  new Set(
    normal(text)
      .split(' ')
      .flatMap((word) => topicOf.get(word) ?? []),
  );
/** «Otros ingresos» is not the salary. */
const isExtra = (text: string) =>
  /\b(otro|otros|other|extra)\b/.test(normal(text));

function similar(a: string, b: string): boolean {
  if (isExtra(a) !== isExtra(b)) return false;
  const other = topicsIn(b);
  if ([...topicsIn(a)].some((topic) => other.has(topic))) return true;
  const words = (text: string) =>
    new Set(
      normal(text)
        .split(' ')
        .filter((w) => w.length > 3),
    );
  const x = words(a);
  const y = words(b);
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared > 0 && shared * 2 >= Math.max(x.size, y.size);
}

/** The assessment's category of a proposal or of a line, in either language. */
const categoryKey = (name: string | undefined) =>
  name ? ([...topicsIn(name)][0] ?? normal(name)) : '';
const proposalCategory = (p: Proposal) =>
  p.id.startsWith('exp:') ? p.id.slice(4) : '';

const fromSource = (line: Line, p: Proposal) =>
  line.id === `import:${p.id}` || line.id.startsWith(`import:${p.id}:`);

/** Another adult's figure is marked in its concept: «Ingresos (Pareja)». */
const ownerOf = (p: Proposal) => /\(([^()]+)\)$/.exec(p.concept)?.[1];

function sameMoney(line: Line, p: Proposal, amount: number | null) {
  if (line.amount === null || amount === null) return false;
  if (line.amount * perYear[line.frequency] === amount * perYear[p.frequency]) {
    return true;
  }
  // A 14-payment salary is often typed as a monthly one of the same amount.
  const pair = [line.frequency, p.frequency].sort().join();
  return pair === 'monthly,pays14' && line.amount === amount;
}

interface Pair {
  index: number;
  line: Line;
  score: number;
  copied: boolean;
}

function compare(
  line: Line,
  p: Proposal,
  amount: number | null,
  index: number,
): Pair | null {
  if (line.kind !== p.kind) return null;
  const named = normal(line.concept) === normal(p.concept);
  let source = fromSource(line, p);
  // Debt keys only mean something within one assessment.
  if (source && p.kind === 'debt') {
    source = named || sameMoney(line, p, amount);
  }
  const figure =
    line.frequency === p.frequency &&
    (amount === null
      ? line.amount !== null &&
        !!p.range &&
        line.amount >= p.range.min &&
        line.amount <= p.range.max
      : line.amount === amount);
  const copied =
    (source && figure) ||
    (source && p.kind === 'debt' && line.amount === amount) ||
    (named && figure);
  if (copied) return { index, line, score: 100, copied };
  if (source) return { index, line, score: 90, copied };
  // A one-off movement is not a recurring figure.
  if (line.frequency === 'once') return null;
  const money = sameMoney(line, p, amount);
  if (named) return { index, line, score: money ? 60 : 50, copied };
  // A line copied for something else is that something else.
  if (line.id.startsWith('import:') && p.kind !== 'debt') return null;

  const mine = proposalCategory(p);
  const theirs = categoryKey(line.category);
  const alike = similar(line.concept, p.concept);
  const owner = ownerOf(p);
  if (owner && !normal(line.concept).includes(normal(owner)) && !money) {
    return null;
  }
  let score = 0;
  if (alike) score = money ? 40 : 30;
  if (mine && theirs === mine) score = Math.max(score, money ? 35 : 20);
  // The same money under another name, unless the categories say otherwise.
  if (!score && money && !(mine && theirs) && !isExtra(p.concept)) score = 10;
  return score ? { index, line, score, copied } : null;
}

/**
 * Matches every proposal against the lines still in force, best pairs first.
 * `amounts` holds the figure that would be copied (null while a range is open).
 * The result has one entry per proposal, in order; null means it is new.
 */
export function findDuplicates(
  lines: readonly Line[],
  list: readonly Proposal[],
  amounts: readonly (number | null)[],
  month: string,
): (Match | null)[] {
  const active = lines.filter((l) => !l.endsIn || l.endsIn >= month);
  const pairs = list
    .flatMap((p, index) =>
      active.flatMap(
        (line) => compare(line, p, amounts[index] ?? null, index) ?? [],
      ),
    )
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const result: (Match | null)[] = list.map(() => null);
  const taken = new Set<string>();
  for (const { index, line, copied } of pairs) {
    if (result[index] || taken.has(line.id)) continue;
    taken.add(line.id);
    result[index] = {
      status: copied ? 'copied' : 'probable',
      lines: [line],
    };
  }
  // A category figure from the assessment covers every line in that category.
  list.forEach((p, index) => {
    const match = result[index];
    const mine = proposalCategory(p);
    if (!match || !mine || match.status === 'copied') return;
    for (const line of active) {
      if (
        !taken.has(line.id) &&
        line.kind === p.kind &&
        line.frequency !== 'once' &&
        categoryKey(line.category) === mine
      ) {
        taken.add(line.id);
        match.lines.push(line);
      }
    }
  });
  return result;
}

export interface Selected {
  proposal: Proposal;
  amount: number;
  /** Only for a probable duplicate. */
  choice: Choice;
  /** The line the person saw when choosing `replace`. */
  target?: string | undefined;
}

export interface Applied {
  data: Dataset;
  added: number;
  replaced: number;
}

/**
 * Applies the selection to the budget as it is now. Matches are worked out
 * again, so a change made meanwhile never turns into a duplicate or replaces a
 * line the person did not see. Replacing goes through `saveLine`: earlier
 * months keep the figure they had, and real amounts stay with the line.
 */
export function applyImport(
  data: Dataset,
  selected: readonly Selected[],
  month: string,
): Applied {
  const matches = findDuplicates(
    data.lines,
    selected.map((s) => s.proposal),
    selected.map((s) => s.amount),
    month,
  );
  let next = data;
  let added = 0;
  let replaced = 0;
  selected.forEach(({ proposal: p, amount, choice, target }, index) => {
    const match = matches[index];
    const figures = {
      concept: p.concept.slice(0, limits.concept),
      amount,
      frequency: p.frequency,
      ...(p.category && { category: p.category }),
    };
    if (match?.status === 'copied') return;
    if (match && choice === 'keep') return;
    if (match && choice === 'replace') {
      const [old, ...more] = match.lines;
      if (!old || more.length || old.id !== target) return;
      const line: Line = { ...old, ...figures };
      // Payment months belong to the old frequency.
      if (old.frequency !== p.frequency) {
        delete line.payMonth;
        delete line.extraMonths;
        delete line.onceIn;
      }
      next = saveLine(next, line, month);
      replaced += 1;
      return;
    }
    const base = lineId(p);
    const id = next.lines.some((l) => l.id === base)
      ? `${base}:${crypto.randomUUID()}`.slice(0, 64)
      : base;
    next = saveLine(next, { id, kind: p.kind, from: month, ...figures }, month);
    added += 1;
  });
  return { data: next, added, replaced };
}
