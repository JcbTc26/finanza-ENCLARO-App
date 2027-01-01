import { useEffect, useRef, useState } from 'react';
import { t } from '../../lib/i18n';
import { useLocale } from '../../lib/i18n/useLocale';
import {
  confirmMonth,
  createDataset,
  removeLine,
  saveLine,
  setActual,
  setPlanned,
} from '../../lib/manager/dataset';
import { DataError } from '../../lib/manager/migrations';
import type { Dataset, Kind, Scope } from '../../lib/manager/model';
import {
  indexedDbStore,
  StaleError,
  type ManagerStore,
  type Stored,
} from '../../lib/manager/store';
import { AppHeader } from '../app/AppHeader';
import { Budget } from './Budget';
import { Evolution } from './Evolution';
import { currentMonth } from './format';
import { Home } from './Home';
import { LineForm } from './LineForm';
import { Settings } from './Settings';
import './manager.css';

const store: ManagerStore = indexedDbStore;

/** The browser may refuse; it is a request, never a promise of permanence. */
const askToPersist = async () =>
  (await navigator.storage?.persist?.()) ?? false;

const tabs = ['home', 'budget', 'evolution', 'settings'] as const;
type Tab = (typeof tabs)[number];
type Status =
  'loading' | 'consent' | 'ready' | 'newer' | 'invalid' | 'unavailable';

function Consent(props: { onAccept: (scope: Scope) => void }) {
  const [scope, setScope] = useState<Scope>('personal');
  return (
    <>
      <h1>{t('manager.consent.title')}</h1>
      <p>{t('manager.consent.where')}</p>
      <p>{t('manager.consent.limits')}</p>
      <label className="fm-field">
        <span>{t('manager.settings.scope')}</span>
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as Scope)}
        >
          <option value="personal">{t('manager.scope.personal')}</option>
          <option value="household">{t('manager.scope.household')}</option>
        </select>
      </label>
      <button
        type="button"
        className="app-primary"
        onClick={() => props.onAccept(scope)}
      >
        {t('manager.consent.accept')}
      </button>
      <a className="app-secondary" href="/">
        {t('manager.consent.decline')}
      </a>
    </>
  );
}

/**
 * FM-02/03. Owns the stored data: it loads it, applies pure changes and writes
 * the result. Nothing is written before consent, and nothing leaves the device.
 */
export function Manager() {
  useLocale();
  const [status, setStatus] = useState<Status>('loading');
  const [stored, setStored] = useState<Stored | null>(null);
  const [tab, setTab] = useState<Tab>('home');
  const today = currentMonth();
  const [month, setMonth] = useState(today);
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [form, setForm] = useState<{ kind: Kind; id?: string } | null>(null);
  const [notice, setNotice] = useState('');
  const [persistent, setPersistent] = useState<boolean | null>(null);
  // Writes run one after another, each on the revision the previous one left.
  const latest = useRef<Stored | null>(null);
  const queue = useRef(Promise.resolve(true));

  const adopt = (next: Stored | null) => {
    latest.current = next;
    setStored(next);
    setStatus(next ? 'ready' : 'consent');
  };
  const load = () =>
    store
      .load()
      .then(adopt, (error: unknown) =>
        setStatus(error instanceof DataError ? error.problem : 'unavailable'),
      );
  useEffect(() => {
    void load();
    void navigator.storage?.persisted?.().then(setPersistent);
  }, []);

  function commit(
    change: (data: Dataset) => Dataset,
    revision?: 'replace',
  ): Promise<boolean> {
    queue.current = queue.current.then(async () => {
      const base = latest.current;
      if (!base) return false;
      try {
        const data = change(base.data);
        const next = await store.save(data, revision ?? base.revision);
        adopt({ data, revision: next });
        setNotice('');
        return true;
      } catch (error) {
        if (error instanceof StaleError) {
          await load();
          setNotice(t('manager.stale'));
        } else setNotice(t('manager.error'));
        return false;
      }
    });
    return queue.current;
  }

  async function accept(scope: Scope) {
    try {
      const data = createDataset(scope, new Date());
      adopt({ data, revision: await store.save(data, 0) });
      setPersistent(await askToPersist());
    } catch {
      setStatus('unavailable');
    }
  }

  async function erase() {
    await store.clear();
    setTab('home');
    setForm(null);
    adopt(null);
  }

  const data = stored?.data;
  const categories = [
    ...new Set(data?.lines.flatMap((l) => l.category ?? []) ?? []),
  ];
  const open = (next: Tab) => {
    setTab(next);
    setForm(null);
    window.scrollTo(0, 0);
  };

  return (
    <div className="app-screen">
      <AppHeader exitHref="/" />
      <main className="app-main fm">
        {notice && (
          <p className="fm-warning" role="alert">
            {notice}
          </p>
        )}
        {status === 'consent' && <Consent onAccept={(s) => void accept(s)} />}
        {(status === 'newer' ||
          status === 'invalid' ||
          status === 'unavailable') && (
          <>
            <h1>{t('manager.title')}</h1>
            <p role="alert">{t(`manager.load.${status}`)}</p>
            {status === 'invalid' && (
              <button
                type="button"
                className="app-secondary fm-danger"
                onClick={() => void erase()}
              >
                {t('manager.erase.button')}
              </button>
            )}
          </>
        )}
        {status === 'ready' && data && form && (
          <LineForm
            key={form.id ?? 'new'}
            line={data.lines.find((l) => l.id === form.id)}
            kind={form.kind}
            month={today}
            categories={categories}
            onSave={(line, another) => {
              void commit((d) => saveLine(d, line, today));
              if (!another) setForm(null);
            }}
            onDelete={
              form.id
                ? () => {
                    void commit((d) => removeLine(d, form.id!));
                    setForm(null);
                  }
                : undefined
            }
            onClose={() => setForm(null)}
          />
        )}
        {status === 'ready' && data && !form && (
          <>
            <h1>
              {tab === 'settings'
                ? t('manager.tab.settings')
                : tab === 'evolution'
                  ? t('manager.evolution.title')
                  : t(`manager.heading.${data.settings.scope}`)}
            </h1>
            {tab === 'home' && (
              <Home
                data={data}
                month={today}
                onAdd={(kind) => setForm({ kind })}
                onConfirm={() => void commit((d) => confirmMonth(d, today))}
              />
            )}
            {tab === 'budget' && (
              <Budget
                data={data}
                month={month}
                today={today}
                onMonth={setMonth}
                onAdd={(kind) => setForm({ kind })}
                onEdit={(id) =>
                  setForm({
                    id,
                    kind: data.lines.find((l) => l.id === id)!.kind,
                  })
                }
                onAmount={(id, amount) =>
                  void commit((d) => {
                    const line = d.lines.find((l) => l.id === id)!;
                    return saveLine(d, { ...line, amount }, today);
                  })
                }
                onPlanned={(id, v) =>
                  void commit((d) => setPlanned(d, id, month, v))
                }
                onActual={(id, v) =>
                  void commit((d) => setActual(d, id, month, v))
                }
                onConfirm={() => void commit((d) => confirmMonth(d, month))}
              />
            )}
            {tab === 'evolution' && (
              <Evolution
                data={data}
                year={year}
                today={today}
                onYear={setYear}
              />
            )}
            {tab === 'settings' && (
              <Settings
                data={data}
                persistent={persistent}
                onChange={(next) => commit(() => next)}
                onRestore={(next) => commit(() => next, 'replace')}
                onErase={erase}
              />
            )}
          </>
        )}
        {(status === 'consent' ||
          (status === 'ready' && tab === 'settings' && !form)) && (
          <a className="app-secondary" href="/acerca-de">
            {t('site.about')}
          </a>
        )}
      </main>
      {status === 'ready' && (
        <nav className="fm-nav" aria-label={t('manager.nav')}>
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => open(id)}
            >
              {t(`manager.tab.${id}`)}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
