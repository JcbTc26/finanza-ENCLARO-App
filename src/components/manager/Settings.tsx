import { useState, type ChangeEvent } from 'react';
import { t } from '../../lib/i18n';
import { chooseLocale, getLocale, intlTag } from '../../lib/i18n/locale';
import {
  BackupError,
  createBackup,
  MAX_FILE,
  MIN_PASSWORD,
  openBackup,
} from '../../lib/manager/backup';
import type { Dataset, Scope } from '../../lib/manager/model';

interface Props {
  data: Dataset;
  persistent: boolean | null;
  onChange: (data: Dataset) => Promise<boolean>;
  onRestore: (data: Dataset) => Promise<boolean>;
  onErase: () => Promise<void>;
}

const date = (iso: string) =>
  new Date(iso).toLocaleDateString(intlTag(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

function download(text: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function Password(props: {
  label: string;
  value: string;
  fresh?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className="fm-field">
      <span>{props.label}</span>
      <input
        type="password"
        autoComplete={props.fresh ? 'new-password' : 'current-password'}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

function Backup({ data, onChange }: Pick<Props, 'data' | 'onChange'>) {
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function create() {
    if (password.length < MIN_PASSWORD) {
      return setMessage(t('manager.backup.short', MIN_PASSWORD));
    }
    if (password !== again) return setMessage(t('manager.backup.mismatch'));
    setBusy(true);
    const now = new Date();
    try {
      const file = await createBackup(data, password, now);
      const name =
        t('manager.backup.file', now.toLocaleDateString('sv-SE')) + '.json';
      // The page cannot know whether the browser saved the file: never say it did.
      download(file, name);
      setPassword('');
      setAgain('');
      await onChange({
        ...data,
        settings: { ...data.settings, lastBackupAt: now.toISOString() },
      });
      setMessage(t('manager.backup.done', name));
    } catch {
      setMessage(t('manager.error'));
    }
    setBusy(false);
  }

  return (
    <section className="fm-card" aria-labelledby="fm-backup">
      <h2 id="fm-backup">{t('manager.backup.title')}</h2>
      <p className="app-muted">
        {data.settings.lastBackupAt
          ? t('manager.backup.last', date(data.settings.lastBackupAt))
          : t('manager.backup.never')}
      </p>
      <p className="app-muted">{t('manager.backup.explain')}</p>
      <Password
        label={t('manager.backup.password')}
        value={password}
        fresh
        onChange={setPassword}
      />
      <Password
        label={t('manager.backup.repeat')}
        value={again}
        fresh
        onChange={setAgain}
      />
      <button
        type="button"
        className="app-secondary"
        disabled={busy}
        onClick={() => void create()}
      >
        {t('manager.backup.create')}
      </button>
      <p role="status">{message}</p>
    </section>
  );
}

function Restore({ data, onRestore }: Pick<Props, 'data' | 'onRestore'>) {
  const [file, setFile] = useState('');
  const [password, setPassword] = useState('');
  const [found, setFound] = useState<{
    data: Dataset;
    exportedAt: string;
  } | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    setFound(null);
    setMessage('');
    if (!chosen) return setFile('');
    if (chosen.size > MAX_FILE) {
      setFile('');
      return setMessage(t('manager.restore.format'));
    }
    setFile(await chosen.text());
  }

  async function check() {
    setBusy(true);
    setMessage('');
    try {
      setFound(await openBackup(file, password));
    } catch (error) {
      setMessage(
        error instanceof BackupError
          ? t(`manager.restore.${error.problem}`)
          : t('manager.error'),
      );
    }
    setBusy(false);
  }

  return (
    <section className="fm-card" aria-labelledby="fm-restore">
      <h2 id="fm-restore">{t('manager.restore.title')}</h2>
      <label className="fm-field">
        <span>{t('manager.restore.choose')}</span>
        <input type="file" accept=".json,application/json" onChange={pick} />
      </label>
      <Password
        label={t('manager.backup.password')}
        value={password}
        onChange={setPassword}
      />
      <button
        type="button"
        className="app-secondary"
        disabled={busy || !file || !password}
        onClick={() => void check()}
      >
        {t('manager.restore.check')}
      </button>
      {found && (
        <div role="group" aria-labelledby="fm-found">
          <p id="fm-found">
            {t(
              'manager.restore.summary',
              date(found.exportedAt),
              found.data.lines.length,
              data.lines.length,
            )}
          </p>
          <button
            type="button"
            className="app-secondary fm-danger"
            onClick={async () => {
              if (await onRestore(found.data)) {
                setFound(null);
                setPassword('');
                setMessage(t('manager.restore.done'));
              }
            }}
          >
            {t('manager.restore.replace')}
          </button>
        </div>
      )}
      <p role="status">{message}</p>
    </section>
  );
}

export function Settings(props: Props) {
  const { data } = props;
  const [word, setWord] = useState('');
  return (
    <>
      <section className="fm-card" aria-labelledby="fm-general">
        <h2 id="fm-general">{t('manager.settings.general')}</h2>
        <label className="fm-field">
          <span>{t('manager.settings.language')}</span>
          <select
            value={getLocale()}
            onChange={(e) => chooseLocale(e.target.value as 'es' | 'en')}
          >
            <option value="es" lang="es">
              Español
            </option>
            <option value="en" lang="en">
              English
            </option>
          </select>
        </label>
        <label className="fm-field">
          <span>{t('manager.settings.scope')}</span>
          <select
            value={data.settings.scope}
            onChange={(e) =>
              void props.onChange({
                ...data,
                settings: {
                  ...data.settings,
                  scope: e.target.value as Scope,
                },
              })
            }
          >
            <option value="personal">{t('manager.scope.personal')}</option>
            <option value="household">{t('manager.scope.household')}</option>
          </select>
        </label>
        <p className="app-muted">{t('manager.settings.from_assessment')}</p>
      </section>
      <Backup data={data} onChange={props.onChange} />
      <Restore data={data} onRestore={props.onRestore} />
      <section className="fm-card" aria-labelledby="fm-privacy">
        <h2 id="fm-privacy">{t('manager.settings.storage')}</h2>
        <p>{t('manager.consent.where')}</p>
        <p>{t('manager.consent.limits')}</p>
        {props.persistent !== null && (
          <p className="app-muted">
            {props.persistent
              ? t('manager.settings.persistent')
              : t('manager.settings.not_persistent')}
          </p>
        )}
      </section>
      <section className="fm-card" aria-labelledby="fm-erase">
        <h2 id="fm-erase">{t('manager.erase.title')}</h2>
        <p>{t('manager.erase.explain')}</p>
        <label className="fm-field">
          <span>{t('manager.erase.type', t('manager.erase.word'))}</span>
          <input
            value={word}
            autoComplete="off"
            onChange={(e) => setWord(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="app-secondary fm-danger"
          disabled={word.trim().toUpperCase() !== t('manager.erase.word')}
          onClick={() => void props.onErase()}
        >
          {t('manager.erase.button')}
        </button>
      </section>
    </>
  );
}
