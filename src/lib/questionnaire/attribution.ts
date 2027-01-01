import type { Range } from './money';

/**
 * Splitting a total between people. Percentages are basis points (20 % =
 * 2000). Nothing unknown is ever shared out: it stays unattributed.
 */
export type Share =
  | { kind: 'percent'; bp: number }
  | { kind: 'amount'; cents: number }
  | { kind: 'unknown' };

export interface Allocation {
  /** `null` when that member's part is unknown. */
  members: Record<string, Range | null>;
  /** What no known share covers. */
  unattributed: Range;
  error: 'over_100_percent' | 'over_total' | null;
}

export const FULL = 10_000;

/** Integer "cents × basis points", rounded half up without float error. */
export function percentOf(cents: number, bp: number): number {
  return Number((BigInt(cents) * BigInt(bp) + 5000n) / 10_000n);
}

export function parsePercent(text: string): number | null {
  const value = text.trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(value)) return null;
  const bp = Math.round(Number(value) * 100);
  return bp <= FULL ? bp : null;
}

/**
 * Splits a total by the declared shares. Never invents an equal split: a share
 * not given stays null and its money stays unattributed.
 */
export function allocate(
  total: Range,
  shares: Record<string, Share>,
): Allocation {
  const members: Allocation['members'] = {};
  // Cumulative rounding: shares adding to 100 % add up to the exact total.
  let bp = 0;
  const done = { min: 0, max: 0 };
  const taken = { min: 0, max: 0 };
  let fixed = 0;
  for (const [key, share] of Object.entries(shares)) {
    if (share.kind === 'percent') {
      const before = { ...done };
      bp += share.bp;
      done.min = percentOf(total.min, bp);
      done.max = percentOf(total.max, bp);
      members[key] = {
        min: done.min - before.min,
        max: done.max - before.max,
      };
    } else if (share.kind === 'amount') {
      fixed += share.cents;
      members[key] = { min: share.cents, max: share.cents };
    } else members[key] = null;
  }
  taken.min = done.min + fixed;
  taken.max = done.max + fixed;
  const error =
    bp > FULL
      ? 'over_100_percent'
      : taken.max > total.max
        ? 'over_total'
        : null;
  return {
    members,
    unattributed: {
      min: Math.max(0, total.min - taken.min),
      max: Math.max(0, total.max - taken.max),
    },
    error,
  };
}
