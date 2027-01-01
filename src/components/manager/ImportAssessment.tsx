/*
 * Copies selected assessment figures into the manager. It runs inside the
 * assessment page because the answers exist only in its memory. Nothing is
 * stored until the person reviews the list and confirms, which is also the
 * consent to store (first time).
 */
import { useState } from 'react';
import { t } from '../../lib/i18n';
import type { Perspective } from '../../lib/assessment';
import {
  isImported,
  lineId,
  proposals,
  type Proposal,
} from '../../lib/manager/assessment';
import { createDataset, saveLine } from '../../lib/manager/dataset';
import { limits } from '../../lib/manager/model';
import { indexedDbStore as store, type Stored } from '../../lib/manager/store';
import type { Facts } from '../../lib/questionnaire/totals';
import {
  currentMonth,
  frequencyLabel,
  kindLabel,
  money,
  readAmount,
  writeAmount,
} from './format';
import './manager.css';

interface Row extends Proposal {
  checked: boolean;
  text: string;
  existing: boolean;
}

export default function ImportAssessment(props: {
  facts: Facts;
  perspective: Perspective;
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [stored, setStored] = useState<Stored | null>(null);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState<number | null>(null);

  async function start() {
    setMessage('');
    try {
      const found = await store.load();
      setStored(found);
      setRows(
        proposals(props.facts, props.perspective).map((p) => {
          const existing = isImported(
            found?.data.lines ?? [],
            p,
            currentMonth(),
          );
          return {
            ...p,
            existing,
            // A range waits for the person's figure.
            checked: !existing && p.amount !== null,
            text: writeAmount(p.amount),
          };
        }),
      );
    } catch {
      setMessage(t('manager.load.unavailable'));
    }
  }

  const change = (id: string, patch: Partial<Row>) =>
    setRows(rows!.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  async function copy() {
    const chosen = rows!.filter((r) => r.checked);
    if (chosen.some((r) => readAmount(r.text) === null)) {
      return setMessage(t('manager.import.need_amounts'));
    }
    const month = currentMonth();
    let found: Stored | null;
    try {
      // The budget may have changed since the list was shown.
      found = await store.load();
    } catch {
      return setMessage(t('manager.load.unavailable'));
    }
    // Erased meanwhile: the consent must be shown again.
    if (!found && stored) return void start();
    let data =
      found?.data ??
      createDataset(
        props.perspective === 'household' ? 'household' : 'personal',
        new Date(),
      );
    const fresh = chosen.filter((r) => !isImported(data.lines, r, month));
    for (const r of fresh) {
      data = saveLine(
        data,
        {
          id: lineId(r),
          kind: r.kind,
          concept: r.concept.slice(0, limits.concept),
          amount: readAmount(r.text),
          frequency: r.frequency,
          from: month,
          ...(r.category && { category: r.category }),
        },
        month,
      );
    }
    try {
      await store.save(data, found?.revision ?? 0);
      void navigator.storage?.persist?.();
      setDone(fresh.length);
      setRows(null);
    } catch {
      setMessage(t('manager.error'));
    }
  }

  return (
    <section className="fm fm-card" aria-labelledby="fm-import">
      <h2 id="fm-import">{t('manager.import.title')}</h2>
      {done !== null ? (
        <>
          <p role="status">{t('manager.import.done', done)}</p>
          <a className="app-secondary" href="/gestor">
            {t('manager.import.open')}
          </a>
        </>
      ) : rows === null ? (
        <>
          <p className="app-muted">{t('manager.import.intro')}</p>
          <button
            type="button"
            className="app-secondary"
            onClick={() => void start()}
          >
            {t('manager.import.start')}
          </button>
        </>
      ) : (
        <>
          {!stored && (
            <>
              <p>{t('manager.consent.where')}</p>
              <p>{t('manager.consent.limits')}</p>
            </>
          )}
          <p className="app-muted">{t('manager.import.review')}</p>
          {!rows.length && <p>{t('manager.import.nothing')}</p>}
          <ul className="fm-lines">
            {rows.map((r) => (
              <li key={r.id}>
                <label className="fm-check">
                  <input
                    type="checkbox"
                    checked={r.checked}
                    disabled={r.existing}
                    onChange={(e) =>
                      change(r.id, { checked: e.target.checked })
                    }
                  />
                  <span>
                    {r.concept} · {kindLabel(r.kind)} ·{' '}
                    {frequencyLabel(r.frequency)}
                  </span>
                </label>
                {r.existing && (
                  <p className="app-muted">{t('manager.import.existing')}</p>
                )}
                <label className="fm-field">
                  <span>
                    {t('manager.import.amount_of', r.concept)}
                    {r.range &&
                      ` ${t('manager.import.range', money(r.range.min), money(r.range.max))}`}
                  </span>
                  <input
                    inputMode="decimal"
                    autoComplete="off"
                    value={r.text}
                    disabled={r.existing}
                    onChange={(e) =>
                      change(r.id, { text: e.target.value, checked: true })
                    }
                  />
                </label>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="app-primary"
            disabled={!rows.some((r) => r.checked)}
            onClick={() => void copy()}
          >
            {stored
              ? t('manager.import.confirm')
              : t('manager.import.confirm_store')}
          </button>
          <button
            type="button"
            className="app-secondary"
            onClick={() => setRows(null)}
          >
            {t('manager.cancel')}
          </button>
        </>
      )}
      <p role="alert">{message}</p>
    </section>
  );
}
