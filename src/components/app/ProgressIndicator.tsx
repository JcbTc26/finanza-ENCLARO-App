import { t } from '../../lib/i18n';
import type { CSSProperties } from 'react';

export function ProgressIndicator({
  current,
  total,
  label = t('progress_indicator.paso_de', current, total),
  segments = false,
}: {
  current: number;
  total: number;
  label?: string;
  /** One visible block per unit, for a count of topics. */
  segments?: boolean;
}) {
  return (
    <div
      className="app-progress"
      data-segments={segments || undefined}
      style={{ '--segments': total } as CSSProperties}
    >
      <span aria-hidden="true">{label}</span>
      <progress value={current} max={total} aria-label={label} />
    </div>
  );
}
