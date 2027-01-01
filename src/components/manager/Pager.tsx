import type { ReactNode } from 'react';
import { t } from '../../lib/i18n';

/** Previous and next around a month or year title. */
export function Pager(props: {
  title: ReactNode;
  onStep: (step: 1 | -1) => void;
}) {
  return (
    <div className="fm-pager">
      <button type="button" onClick={() => props.onStep(-1)}>
        <span aria-hidden="true">‹</span>
        <span className="app-sr-only">{t('manager.budget.previous')}</span>
      </button>
      {props.title}
      <button type="button" onClick={() => props.onStep(1)}>
        <span aria-hidden="true">›</span>
        <span className="app-sr-only">{t('manager.budget.next')}</span>
      </button>
    </div>
  );
}
