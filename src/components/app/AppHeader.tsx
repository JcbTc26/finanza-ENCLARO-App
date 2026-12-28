interface Props {
  onBack?: (() => void) | undefined;
  exitHref: string;
}

export function AppHeader({ onBack, exitHref }: Props) {
  return (
    <header className="app-header">
      <div className="app-header__side">
        {onBack && (
          <button type="button" className="app-icon-button" onClick={onBack}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
            <span className="app-sr-only">Volver al paso anterior</span>
          </button>
        )}
      </div>
      <img
        src="/brand/enclaro-logo-horizontal-compact.svg"
        width="1671"
        height="533"
        alt="ENCLARO"
      />
      <a className="app-header__exit" href={exitHref}>
        Salir
      </a>
    </header>
  );
}
