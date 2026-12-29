import type { CSSProperties } from 'react';

export function ProgressIndicator({
  current,
  total,
  label = `Paso ${current} de ${total}`,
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
