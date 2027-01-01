import { t } from '../../lib/i18n';
import { formatSummary, type Range } from '../../lib/questionnaire/money';

const one = (cents: number) => (
  <span className="app-amount">{formatSummary(cents)}</span>
);

/** A summary amount or range. Each figure stays whole on its line. */
export function Amount({ range }: { range: Range }) {
  if (range.min === range.max) return one(range.min);
  return (
    <>
      {one(range.min)}
      {t('amount.a')}
      {one(range.max)}
    </>
  );
}
