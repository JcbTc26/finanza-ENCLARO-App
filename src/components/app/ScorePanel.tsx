import type { Perspective } from '../../lib/assessment';
import { scoreAssessment, type ScoreSource } from '../../lib/score/assess';
import {
  bandOf,
  PARAMS,
  type DimensionId,
  type DimensionScore,
  type Score,
  type Warning,
  type WarningId,
} from '../../lib/score/score';
import type { Range } from '../../lib/questionnaire/money';
import './score.css';

/*
 * P06.3: development preview only (see DiagnosisScreen). It only words what the
 * scoring engine returns, and recalculates on every render.
 */

const dimensionNames: Record<DimensionId, string> = {
  balance: 'Margen de cada mes',
  liquidity: 'Dinero disponible para imprevistos',
  debt: 'Peso de las cuotas',
  stability: 'Estabilidad de los ingresos',
};

const dimensionHelp: Record<DimensionId, string> = {
  balance: 'Lo que queda de los ingresos después de gastos y cuotas.',
  liquidity:
    'Meses de gastos esenciales y cuotas que cubre tu dinero, una vez apartados los pagos grandes que ya conoces.',
  debt: 'Parte de los ingresos que se va en cuotas.',
  stability: 'Si un mes flojo seguiría cubriendo lo imprescindible.',
};

/** What is certain and what only may happen are worded apart. */
const warningTexts: Record<WarningId, [sure: string, possible: string]> = {
  distress: [
    'Hay un embargo, desahucio o concurso en marcha.',
    'Puede haber un proceso por deudas en marcha.',
  ],
  arrears: ['Hay pagos atrasados.', 'Puede haber pagos atrasados.'],
  uncovered: [
    'Los ingresos no cubren los gastos esenciales y las cuotas.',
    'Los ingresos podrían no cubrir los gastos esenciales y las cuotas.',
  ],
  upcoming: [
    'Los pagos grandes de los próximos tres meses no quedan cubiertos.',
    'Los pagos grandes de los próximos tres meses podrían no quedar cubiertos.',
  ],
  deficit: [
    'Cada mes sale más dinero del que entra.',
    'Puede que cada mes salga más dinero del que entra.',
  ],
  cushion: [
    'El dinero disponible cubre menos de un mes.',
    'El dinero disponible podría cubrir menos de un mes.',
  ],
  low_month: [
    'Algún mes los ingresos no cubren lo imprescindible.',
    'Algún mes los ingresos podrían no cubrir lo imprescindible.',
  ],
};

const missingTexts: Record<string, string> = {
  income: 'los ingresos',
  outgoings: 'todos los gastos y cuotas',
  instalments: 'las cuotas de las deudas',
  essentials: 'qué gastos son esenciales y cuánto suman',
  cash: 'el dinero disponible',
  upcoming: 'los pagos grandes de los próximos tres meses',
  arrears: 'si hay pagos atrasados',
  lowest_income: 'cuánto entra en los meses flojos',
  inconsistent_figures: 'revisar las cifras que no coinciden entre sí',
  wide_range:
    'afinar las cifras aproximadas: con ellas el resultado puede cambiar demasiado',
};

const confidenceTexts = {
  high: 'Alta: cifras exactas y coherentes, tal como se han declarado.',
  medium: 'Media: hay cifras aproximadas o detalles sin confirmar.',
} as const;

const limitationTexts = {
  no_future_guarantee:
    'Describe el momento actual. No garantiza que no vaya a haber problemas.',
  members_not_assessed:
    'Valora las cuentas del hogar en conjunto, no la situación de cada persona.',
} as const;

const number = ({ min, max }: Range) =>
  min === max ? `${min}` : `De ${min} a ${max}`;

/** Said next to the band, so that savings never make it read as fine. */
const flags: Partial<Record<WarningId, string>> = {
  distress: 'con un proceso por deudas',
  arrears: 'con pagos atrasados',
  uncovered: 'sin cubrir lo imprescindible',
  upcoming: 'con pagos próximos sin cubrir',
  deficit: 'con déficit cada mes',
};

/** A confirmed deficit is always named, also next to a graver one. */
const flagged = (warnings: Warning[]) =>
  warnings
    .filter((w) => w.confirmed && w.critical)
    .flatMap((w) => flags[w.id] ?? []);

/** A serious condition replaces a reassuring name; it never sits beside it. */
function situation(score: number, warnings: Warning[]) {
  const band = bandOf(score);
  const sure = flagged(warnings);
  if (sure.length) {
    const text = sure.join(', ');
    return score < 40
      ? `${band}, ${text}`
      : text.charAt(0).toUpperCase() + text.slice(1);
  }
  const open = warnings.some((w) => w.critical);
  return open && score >= 80 ? `${band}, con avisos por confirmar` : band;
}

const tone = (score: number, alert: boolean) =>
  alert || score < 40 ? 'bad' : score < 80 ? 'mid' : 'good';

const pointsText = (n: number) => `${n} ${n === 1 ? 'punto' : 'puntos'}`;
const upTo = ({ min, max }: Range) =>
  min === max ? pointsText(max) : `entre ${min} y ${pointsText(max)}`;

function Warnings({ items }: { items: Warning[] }) {
  if (!items.length) return null;
  return (
    <div className="score-warnings">
      <h3>Avisos importantes</h3>
      <ul>
        {items.map((w) => (
          <li key={w.id} data-critical={w.critical && w.confirmed}>
            <strong>{w.confirmed ? 'Confirmado' : 'Posible'}:</strong>{' '}
            {warningTexts[w.id][w.confirmed ? 0 : 1]}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Largest first; what rounds to nothing is left out. */
function factors(items: DimensionScore[], key: 'adds' | 'loses') {
  return items
    .filter((d) => (d[key]?.max ?? 0) > 0)
    .sort((a, b) => b[key]!.max - a[key]!.max);
}

function Factors({ score }: { score: Score }) {
  const adds = factors(score.dimensions, 'adds');
  const loses = factors(score.dimensions, 'loses');
  return (
    <div className="score-factors">
      {adds.length > 0 && (
        <div>
          <h3>Lo que suma</h3>
          <ul>
            {adds.map((d) => (
              <li key={d.id}>
                {dimensionNames[d.id]}: {upTo(d.adds!)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {(loses.length > 0 || score.caps.length > 0) && (
        <div>
          <h3>Lo que falta para llegar a 100</h3>
          <ul>
            {score.caps.map((c) => (
              <li key={c.id}>
                {warningTexts[c.id][0].replace(/\.$/, '')}: {upTo(c.removes)}
              </li>
            ))}
            {loses.map((d) => (
              <li key={d.id}>
                {dimensionNames[d.id]}: {upTo(d.loses!)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Explanation({ score }: { score: Score }) {
  return (
    <>
      <details>
        <summary>Resultado por áreas</summary>
        <dl className="report-evidence">
          {score.dimensions.map((d) => (
            <div key={d.id}>
              <dt>{dimensionNames[d.id]}</dt>
              <dd>
                {d.points ? `${number(d.points)} sobre 100` : 'Faltan datos'}
              </dd>
              <dd className="app-muted">{dimensionHelp[d.id]}</dd>
            </div>
          ))}
        </dl>
      </details>
      <details>
        <summary>Cómo se calcula</summary>
        <p>
          Se parte de dos áreas: el margen de cada mes ({PARAMS.weights.balance}{' '}
          partes) y el dinero disponible ({PARAMS.weights.liquidity} partes).
          Las cuotas pueden restar hasta {PARAMS.weights.debt} puntos y los
          ingresos inestables hasta {PARAMS.weights.stability}. No tener deudas
          no suma puntos.
        </p>
        <p>
          Los pagos atrasados, un proceso por deudas o no cubrir lo
          imprescindible limitan además el resultado. No cuentan el nivel de
          ingresos, el patrimonio, los hábitos ni en qué se gasta.
        </p>
        <p>
          Situación: de 0 a 39, Vulnerable; de 40 a 79, Ajustada; de 80 a 100,
          Sólida. Los pesos y los cortes son provisionales.
        </p>
      </details>
    </>
  );
}

interface Props extends ScoreSource {
  perspective: Perspective;
  onPlan: () => void;
}

export default function ScorePanel(props: Props) {
  const { perspective, onPlan, ...source } = props;
  const score = scoreAssessment(source).find(
    (s) => s.perspective === perspective,
  );
  if (!score) return null;
  const value = score.score;
  const alerts = flagged(score.warnings);
  const colour = value ? tone(value.min, alerts.length > 0) : 'mid';
  return (
    <section className="score" aria-labelledby="score-title">
      <h2 id="score-title">
        {perspective === 'household'
          ? 'Salud financiera del hogar'
          : 'Tu salud financiera'}
      </h2>
      <p className="score-preview">
        Vista previa experimental: la metodología no está aprobada.
      </p>
      {/* Before the number: they hold whatever it says. */}
      <Warnings items={score.warnings} />
      {value ? (
        <>
          <p className="score-value">
            <strong>{number(value)}</strong> <span>sobre 100</span>
          </p>
          <div className="score-meter" data-tone={colour} aria-hidden>
            <span className="score-fill" style={{ width: `${value.min}%` }} />
            {value.max > value.min && (
              <span
                className="score-span"
                style={{
                  left: `${value.min}%`,
                  width: `${value.max - value.min}%`,
                }}
              />
            )}
          </div>
          <p className="score-band">
            Situación (nombre provisional):{' '}
            <strong>{situation(value.min, score.warnings)}</strong>
          </p>
          <p>Confianza {confidenceTexts[score.confidence!]}</p>
        </>
      ) : (
        <>
          <p>
            <strong>Todavía no podemos calcular la puntuación.</strong> Falta:
          </p>
          <ul>
            {[...new Set(score.missing)].map((m) => (
              <li key={m}>{missingTexts[m] ?? m}</li>
            ))}
          </ul>
          <p className="app-muted">Lo que no sabemos no se cuenta como cero.</p>
        </>
      )}
      {value && <Factors score={score} />}
      <Explanation score={score} />
      <ul className="app-muted score-limits">
        {score.limitations.map((l) => (
          <li key={l}>{limitationTexts[l]}</li>
        ))}
        <li>
          Depender de un solo ingreso o tener personas a cargo no resta puntos:
          son factores de vulnerabilidad, no fallos. Míralos en el diagnóstico.
        </li>
        <li>
          No mide tu solvencia para pedir crédito ni es una recomendación de
          inversión.
        </li>
      </ul>
      <button type="button" className="app-secondary" onClick={onPlan}>
        Ir al plan de mejora
      </button>
    </section>
  );
}
