import { t } from '../../lib/i18n';
import { chooseLocale } from '../../lib/i18n/locale';
import { useCurrentLocale } from '../../lib/i18n/useLocale';
interface Props {
  onBack?: (() => void) | undefined;
  exitHref: string;
}

export function AppHeader({ onBack, exitHref }: Props) {
  const other = useCurrentLocale() === 'es' ? 'en' : 'es';
  return (
    <header className="app-header">
      <div className="app-header__side">
        {onBack && (
          <button type="button" className="app-icon-button" onClick={onBack}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
            <span className="app-sr-only">
              {t('app_header.volver_al_paso_anterior')}
            </span>
          </button>
        )}
      </div>
      <img
        src="/brand/enclaro-logo-horizontal-compact.svg"
        width="1671"
        height="533"
        alt="ENCLARO"
      />
      <div className="app-header__end">
        {/* Named in the language it switches to, and read in it. */}
        <button
          type="button"
          className="app-header__lang"
          lang={other}
          onClick={() => chooseLocale(other)}
        >
          {other.toUpperCase()}
          <span className="app-sr-only">
            {other === 'en' ? ' English' : ' Español'}
          </span>
        </button>
        <a className="app-header__exit" href={exitHref}>
          {t('app_header.salir')}
        </a>
      </div>
    </header>
  );
}
