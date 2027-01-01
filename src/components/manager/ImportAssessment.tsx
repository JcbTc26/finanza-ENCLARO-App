/*
 * Copies selected assessment figures into the manager. It runs inside the
 * assessment page because the answers exist only in its memory. Nothing is
 * stored until the person reviews the list and confirms, which is also the
 * consent to store (first time).
 */
import { useState } from 'react';
import { t } from '../../lib/i18n';
import type { Perspective } from '../../lib/assessment';
import { proposals, type Proposal } from '../../lib/manager/assessment';
import { createDataset } from '../../lib/manager/dataset';
import {
  applyImport,
  findDuplicates,
  type Choice,
} from '../../lib/manager/duplicates';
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
  /** What to do if it turns out to be a probable duplicate. */
  choice: Choice;
}

const choices: Choice[] = ['keep', 'replace', 'both'];

export default function ImportAssessment(props: {
  facts: Facts;
  perspective: Perspective;
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [stored, setStored] = useState<Stored | null>(null);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState<[number, number] | null>(null);
  // Worked out on every change: a typed figure can reveal a duplicate.
  const matches = rows
    ? findDuplicates(
        stored?.data.lines ?? [],
        rows,
        rows.map((r) => readAmount(r.text)),
        currentMonth(),
      )
    : [];
  const wanted = (r: Row, index: number) =>
    matches[index] ? r.choice !== 'keep' : r.checked;

  async function start() {
    setMessage('');
    try {
      const found = await store.load();
      setStored(found);
      setRows(
        proposals(props.facts, props.perspective).map((p) => ({
          ...p,
          // A range waits for the person's figure.
          checked: p.amount !== null,
          text: writeAmount(p.amount),
          choice: 'keep',
        })),
      );
    } catch {
      setMessage(t('manager.load.unavailable'));
    }
  }

  const change = (id: string, patch: Partial<Row>) =>
    setRows(rows!.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  async function copy() {
    const selected = rows!.flatMap((r, index) => {
      const match = matches[index];
      if (match?.status === 'copied' || !wanted(r, index)) return [];
      return [{ row: r, target: match?.lines[0]?.id }];
    });
    if (selected.some(({ row }) => readAmount(row.text) === null)) {
      return setMessage(t('manager.import.need_amounts'));
    }
    let found: Stored | null;
    try {
      // The budget may have changed since the list was shown.
      found = await store.load();
    } catch {
      return setMessage(t('manager.load.unavailable'));
    }
    // Erased meanwhile: the consent must be shown again.
    if (!found && stored) return void start();
    const result = applyImport(
      found?.data ??
        createDataset(
          props.perspective === 'household' ? 'household' : 'personal',
          new Date(),
        ),
      selected.map(({ row, target }) => ({
        proposal: row,
        amount: readAmount(row.text)!,
        choice: row.choice,
        target,
      })),
      currentMonth(),
    );
    try {
      await store.save(result.data, found?.revision ?? 0);
      void navigator.storage?.persist?.();
      setDone([result.added, result.replaced]);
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
          <p role="status">{t('manager.import.done', ...done)}</p>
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
            {rows.map((r, index) => {
              const match = matches[index];
              const copied = match?.status === 'copied';
              const title = `${r.concept} · ${kindLabel(r.kind)} · ${frequencyLabel(r.frequency)}`;
              return (
                <li key={r.id}>
                  {match && !copied ? (
                    <p>{title}</p>
                  ) : (
                    <label className="fm-check">
                      <input
                        type="checkbox"
                        checked={!copied && r.checked}
                        disabled={copied}
                        onChange={(e) =>
                          change(r.id, { checked: e.target.checked })
                        }
                      />
                      <span>{title}</span>
                    </label>
                  )}
                  {copied && (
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
                      disabled={copied}
                      onChange={(e) =>
                        change(r.id, { text: e.target.value, checked: true })
                      }
                    />
                  </label>
                  {match && !copied && (
                    <fieldset className="fm-duplicate">
                      <legend>{t('manager.import.probable')}</legend>
                      <ul>
                        {match.lines.map((line) => (
                          <li key={line.id}>
                            {line.concept} · {money(line.amount)} ·{' '}
                            {frequencyLabel(line.frequency)}
                          </li>
                        ))}
                      </ul>
                      {choices
                        // Replacing several lines would mean deleting some.
                        .filter(
                          (c) => c !== 'replace' || match.lines.length === 1,
                        )
                        .map((c) => (
                          <label className="fm-check" key={c}>
                            <input
                              type="radio"
                              name={`duplicate-${r.id}`}
                              checked={r.choice === c}
                              onChange={() => change(r.id, { choice: c })}
                            />
                            <span>{t(`manager.import.${c}`)}</span>
                          </label>
                        ))}
                    </fieldset>
                  )}
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className="app-primary"
            disabled={
              !rows.some(
                (r, i) => matches[i]?.status !== 'copied' && wanted(r, i),
              )
            }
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
