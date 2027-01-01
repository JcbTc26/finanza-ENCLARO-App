import { t } from '../../lib/i18n';
import type { ReactNode } from 'react';
import { euros, percent } from '../../lib/detection/base';
import { monthsText } from '../../lib/diagnosis/insights';
import {
  severityLabels,
  stateLabels,
  urgencyLabels,
  type Figure,
  type Flow,
  type Problem,
  type Statement,
  type View,
} from '../../lib/diagnosis/types';
import { formatEuros, type Range } from '../../lib/questionnaire/money';
import { Amount } from './Amount';

/*
 * One view of a P04.2 diagnosis, in reading order. It only formats: every
 * figure, state and sentence comes from the domain.
 */

/** Signed amounts read as "-200 € a 50 €" instead of "entre". */
const signed = ({ min, max }: Range) =>
  min === max ? formatEuros(min) : `${formatEuros(min)} a ${formatEuros(max)}`;

/** Basis points. */
const share = ({ min, max }: Range) =>
  min === max
    ? percent(min / 10_000)
    : `${percent(min / 10_000)} a ${percent(max / 10_000)}`;

const confidences = { high: 'alta', medium: 'media', low: 'baja' } as const;

function Statements({ items }: { items: Statement[] }) {
  return (
    <ul>
      {items.map((s) => (
        <li key={s.text}>
          {s.kind === 'unknown' && t('report.falta_saber')}
          {s.text}
        </li>
      ))}
    </ul>
  );
}

/** Habits. With more people at home, shown only when asked for. */
function Personal({ items, hide }: { items: Statement[]; hide: boolean }) {
  if (!items.length) return null;
  if (!hide) return <Statements items={items} />;
  return (
    <details>
      <summary>{t('report.ver_algo_que_es_solo')}</summary>
      <p className="app-muted">
        {t('report.en_un_dispositivo_compartido_otra')}
      </p>
      <Statements items={items} />
    </details>
  );
}

function Tile(props: {
  label: string;
  flow: Flow | null;
  note?: string | undefined;
  tone?: 'bad' | undefined;
}) {
  const { label, flow, note, tone } = props;
  return (
    <div className="report-figure" data-tone={tone}>
      <dt>{label}</dt>
      <dd>
        {flow ? (
          <>
            <strong>
              <Amount range={flow.amount} />
            </strong>
            <span>{t('report.al_mes')}</span>
            <span className="report-figure__more">
              <Amount range={flow.annual} />
              {t('report.al_ano')}
            </span>
            {note && <span className="report-figure__more">{note}</span>}
          </>
        ) : (
          <strong className="report-figure__none">
            {t('report.faltan_datos')}
          </strong>
        )}
      </dd>
    </div>
  );
}

/** Margin and coverage first: they answer "how am I doing". */
function KeyFigures({ view }: { view: View }) {
  const { income, out } = view.distribution;
  const margin = view.figures.find((f) => f.id === 'monthly_margin');
  const covered = view.figures.find((f) => f.id === 'emergency_coverage');
  return (
    <section aria-labelledby="report-figures">
      <h2 id="report-figures" className="app-sr-only">
        {t('report.resumen_mensual')}
      </h2>
      <dl className="report-figures report-tiles">
        <Tile
          label={t('report.margen_mensual')}
          note={
            margin?.ratio && t('report.de_los_ingresos', share(margin.ratio))
          }
          tone={margin?.amount && margin.amount.min < 0 ? 'bad' : undefined}
          flow={
            margin?.amount && margin.annual
              ? { amount: margin.amount, annual: margin.annual }
              : null
          }
        />
        <div className="report-figure">
          <dt>{t('report.el_dinero_disponible_cubre')}</dt>
          <dd>
            {covered?.months ? (
              <>
                <strong>
                  <span className="app-amount">
                    {monthsText(covered.months)}
                  </span>
                </strong>
                <span className="report-figure__more">
                  {t('report.de_gastos_esenciales_y_cuotas')}
                </span>
              </>
            ) : (
              <strong className="report-figure__none">
                {t('report.faltan_datos')}
              </strong>
            )}
          </dd>
        </div>
        <Tile label={t('report.ingresos_netos')} flow={income} />
        <Tile label={t('report.gastos_y_cuotas')} flow={out} />
      </dl>
      {margin?.note && <p className="app-muted">{margin.note}</p>}
    </section>
  );
}

/** Money at hand and net worth are different things and are shown apart. */
function Holdings({ view }: { view: View }) {
  const find = (id: string) => view.figures.find((f) => f.id === id);
  const rows = [
    ['available_cash', t('report.disponible_para_pagos')],
    ['restricted_cash', ''],
    ['net_worth', t('report.bienes_y_dinero_menos_deudas')],
  ] as const;
  if (!find('available_cash') && !find('net_worth')) return null;
  return (
    <section aria-labelledby="report-holdings">
      <h2 id="report-holdings">{t('report.dinero_y_patrimonio')}</h2>
      <dl className="report-figures">
        {rows.map(([id, note]) => {
          const f = find(id);
          if (!f?.amount) return null;
          return (
            <div className="report-figure" key={id}>
              <dt>{f.label}</dt>
              <dd>
                <strong>
                  <Amount range={f.amount} />
                </strong>
              </dd>
              {note && <dd className="report-figure__note">{note}</dd>}
            </div>
          );
        })}
      </dl>
    </section>
  );
}

function Distribution({ view }: { view: View }) {
  const { income, slices } = view.distribution;
  // Bars are relative to whichever is larger: what comes in or what goes out.
  const top = Math.max(
    income?.amount.max ?? 0,
    slices.reduce((n, s) => n + s.amount.max, 0),
  );
  const bar = (amount: Range) => (
    <span className="report-bar" aria-hidden="true">
      <span style={{ width: `${(amount.max / top) * 100}%` }} />
    </span>
  );
  return (
    <section aria-labelledby="report-distribution">
      <h2 id="report-distribution">{t('report.distribucion_del_gasto')}</h2>
      {slices.length === 0 ? (
        <p>{t('report.faltan_datos_de_gastos_o')}</p>
      ) : (
        <ul className="report-bars">
          {income && (
            <li data-kind="income">
              <p>
                <span>{t('report.ingresos_al_mes')}</span>
                <strong>
                  <Amount range={income.amount} />
                </strong>
              </p>
              {bar(income.amount)}
            </li>
          )}
          {slices.map((s) => (
            <li key={s.id} data-kind={s.id}>
              <p>
                <span>{s.label}</span>
                <strong>
                  <Amount range={s.amount} />
                </strong>
              </p>
              {bar(s.amount)}
              {s.share && (
                <p className="app-muted">
                  {share(s.share)}
                  {t('report.de_los_ingresos_2')}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The box under a problem: headline figures, each marked month or year. */
export function Impact({ problem }: { problem: Problem }) {
  const { monthlyGap, annualGap, essentialGap, periodGap } = problem.impact;
  const lines: [string, string, ReactNode][] = [];
  const both = (monthly: Range, annual: Range) => (
    <>
      <Amount range={monthly} />
      {t('report.al_mes_2')}
      <Amount range={annual} />
      {t('report.al_ano')}
    </>
  );
  if (essentialGap && essentialGap.max > 0) {
    lines.push([
      'essential',
      t('report.falta_para_los_gastos_esenciales'),
      <>
        <Amount range={essentialGap} />
        {t('report.al_mes_3')}
      </>,
    ]);
  }
  if (monthlyGap && annualGap) {
    lines.push([
      'total',
      t('report.falta_en_total'),
      both(monthlyGap, annualGap),
    ]);
  }
  if (periodGap && periodGap.max > 0) {
    lines.push([
      'period',
      t('report.en_tres_meses_podrian_faltar'),
      <>
        {t('report.hasta')}
        <Amount range={{ min: periodGap.max, max: periodGap.max }} />
      </>,
    ]);
  }
  problem.impact.cost.forEach((i, at) =>
    lines.push([
      `cost${at}`,
      i.source ?? t('report.coste_estimado'),
      both(i.monthly, i.annual),
    ]),
  );
  problem.impact.possibleSaving.forEach((i, at) =>
    lines.push([
      `saving${at}`,
      `${t('report.ahorro_posible_estimado_solo_si')}${i.source ? ` (${i.source.toLowerCase()})` : ''}`,
      both(i.monthly, i.annual),
    ]),
  );
  if (!lines.length) return null;
  return (
    <ul className="report-impact">
      {lines.map(([key, label, value]) => (
        <li key={key}>
          {label}: <strong>{value}.</strong>
        </li>
      ))}
    </ul>
  );
}

function ProblemItem(props: { problem: Problem; at: number; hide: boolean }) {
  const { problem, at, hide } = props;
  const [detected, ...rest] = problem.statements;
  const habits = rest.filter((s) => s.sensitive);
  const open = rest.filter((s) => !s.sensitive);
  // Only the most pressing keep their explanation in full view.
  const urgent = problem.effectiveLevel <= 2;
  const why = (
    <p>
      <strong>{t('report.por_que_importa')}</strong> {problem.why}
    </p>
  );
  return (
    <li className="report-problem" data-level={urgent ? 'high' : 'mid'}>
      <p className="report-problem__tag">
        {t('report.prioridad')}
        {at} · {urgencyLabels[problem.urgency]}
        {problem.severity && ` · ${severityLabels[problem.severity]}`}
      </p>
      <h3>{problem.title}</h3>
      {problem.confirmFirst ? (
        <p className="app-muted">
          {t('report.no_esta_confirmado_antes_conviene')}
        </p>
      ) : (
        !problem.confirmed && (
          <p className="app-muted">{t('report.es_una_senal_no_esta')}</p>
        )
      )}
      <p>{detected!.text}</p>
      {urgent && why}
      <Impact problem={problem} />
      <details>
        <summary>
          {urgent
            ? t('report.en_que_se_basa')
            : t('report.por_que_importa_y_en')}
          <span className="app-sr-only">: {problem.title}</span>
        </summary>
        {!urgent && why}
        {problem.evidence.length > 0 && (
          <dl className="report-evidence">
            {problem.evidence.map((e) => (
              <div key={e.label}>
                <dt>{e.label}</dt>
                <dd>{e.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {open.length > 0 && <Statements items={open} />}
        {problem.explanations.length > 0 && (
          <>
            <h4>{t('report.cuanto_pesa_cada_pago')}</h4>
            <ul>
              {problem.explanations.map((x) => (
                <li key={x.component}>
                  {x.label}
                  {x.amount && t('report.al_mes_4', euros(x.amount))}. {x.text}
                </li>
              ))}
            </ul>
          </>
        )}
        <Personal items={habits} hide={hide} />
        <p className="app-muted">
          {t('report.confianza_en_los_datos')}
          {confidences[problem.confidence]}.
        </p>
      </details>
    </li>
  );
}

/** The first ones in full view; the rest one tap away. */
const SHOWN = 3;

function Problems({ view, hide }: { view: View; hide: boolean }) {
  const { problems } = view;
  const list = (from: number, to?: number) => (
    <ol className="report-list">
      {problems.slice(from, to).map((p, i) => (
        <ProblemItem key={p.id} problem={p} at={from + i + 1} hide={hide} />
      ))}
    </ol>
  );
  return (
    <section aria-labelledby="report-problems">
      <h2 id="report-problems">{t('report.prioridades')}</h2>
      {problems.length === 0 ? (
        <p>{t('report.no_vemos_problemas_en_lo')}</p>
      ) : (
        list(0, SHOWN)
      )}
      {problems.length > SHOWN && (
        <details>
          <summary>
            {t('report.otros_asuntos')}
            {problems.length - SHOWN})
          </summary>
          {list(SHOWN)}
        </details>
      )}
    </section>
  );
}

function Help({ view }: { view: View }) {
  if (!view.resources.length) return null;
  return (
    <section aria-labelledby="report-help">
      <h2 id="report-help">{t('report.donde_pedir_ayuda')}</h2>
      <ul className="report-help">
        {view.resources.map((r) => (
          <li key={r.id}>
            <a href={r.url} target="_blank" rel="noreferrer">
              {r.organisation}
              <span className="app-sr-only">
                {t('report.se_abre_en_otra_pestana')}
              </span>
            </a>
            <p className="app-muted">
              {r.summary} {r.eligibility}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function figureValue(f: Figure) {
  if (f.months) return monthsText(f.months);
  if (!f.amount) return f.ratio ? share(f.ratio) : '';
  const per = {
    month: t('report.al_mes_3'),
    year: t('report.al_ano'),
    quarter: t('report.en_tres_meses'),
    once: '',
  }[f.period ?? 'once'];
  return `${signed(f.amount)}${per}`;
}

/** Figures already shown at the top are not repeated. */
const above = [
  'monthly_margin',
  'emergency_coverage',
  'available_cash',
  'restricted_cash',
  'net_worth',
];

function Details({ view, hide }: { view: View; hide: boolean }) {
  const figures = view.figures.filter(
    (f) => !above.includes(f.id) && !f.id.startsWith('possible_saving'),
  );
  return (
    <details className="report-more">
      <summary>{t('report.mas_cifras')}</summary>
      {figures.length > 0 && (
        <dl className="report-evidence">
          {figures.map((f) => (
            <div key={f.id}>
              <dt>{f.label}</dt>
              <dd>
                {figureValue(f)}
                {f.amount && f.annual && f.period === 'month' && (
                  <span>
                    {' '}
                    · {euros(f.annual)}
                    {t('report.al_ano')}
                  </span>
                )}
                {f.amount && f.ratio && (
                  <span>
                    {' '}
                    · {share(f.ratio)}
                    {t('report.de_los_ingresos_2')}
                  </span>
                )}
              </dd>
              {f.note && <dd className="app-muted">{f.note}</dd>}
            </div>
          ))}
        </dl>
      )}
      {view.debts.length > 0 && (
        <>
          <h3>{t('report.deudas')}</h3>
          <ul>
            {view.debts.map((d) => (
              <li key={d.id}>
                {d.label}:{' '}
                {d.balance ? euros(d.balance) : t('report.saldo_sin_conocer')},{' '}
                {d.payment
                  ? t('report.cuota_de', euros(d.payment))
                  : t('report.cuota_sin_conocer')}
                , {d.rate}.
              </li>
            ))}
          </ul>
        </>
      )}
      {view.declared.length > 0 && (
        <>
          <h3>{t('report.tu_valoracion_ante_imprevistos')}</h3>
          <Personal
            items={view.declared.filter((s) => s.sensitive)}
            hide={hide}
          />
          <Statements items={view.declared.filter((s) => !s.sensitive)} />
        </>
      )}
      {view.independence.length > 0 && (
        <>
          <h3>{t('report.tu_dinero_propio')}</h3>
          <Personal items={view.independence} hide={hide} />
        </>
      )}
      {view.lenses
        .filter(
          (lens) =>
            lens.id !== 'net_worth' ||
            !view.figures.some((f) => f.id === 'net_worth'),
        )
        .map((lens) => (
          <div key={lens.id}>
            <h3>{lens.label}</h3>
            {lens.id === 'behaviour' ? (
              lens.statements.length ? (
                <Personal items={lens.statements} hide={hide} />
              ) : (
                <p>{stateLabels[lens.state]}.</p>
              )
            ) : (
              <Statements items={lens.statements} />
            )}
          </div>
        ))}
    </details>
  );
}

function Areas({ view }: { view: View }) {
  return (
    <section aria-labelledby="report-areas">
      <h2 id="report-areas">{t('report.analisis_por_areas')}</h2>
      <ul className="report-areas">
        {view.dimensions.map((d) => (
          <li key={d.id} data-state={d.state} data-area={d.id}>
            <details>
              <summary>
                <span>{d.label}</span>
                <span className="report-state">
                  {stateLabels[d.state]}
                  {d.incomplete && t('report.faltan_datos_2')}
                </span>
              </summary>
              {d.note && <p>{d.note}</p>}
              {d.blockers.length > 0 ? (
                <ul>
                  {d.blockers.map((b) => (
                    <li key={b.text}>{b.text}</li>
                  ))}
                </ul>
              ) : d.note ? null : d.signals.length ? (
                <p>{t('report.lo_explicamos_arriba_en_prioridades')}</p>
              ) : (
                <p>{t('report.con_los_datos_que_has')}</p>
              )}
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Areas that cannot be valued for want of a rule or of shareable data. */
export const limitTexts = (view: View) => [
  ...new Set(
    view.dimensions.flatMap((d) =>
      d.blockers
        .filter((b) => b.reason === 'no_rule' || b.reason === 'private')
        .map((b) => `${d.label}: ${b.text}`),
    ),
  ),
];

export function Report({ view, hide }: { view: View; hide: boolean }) {
  return (
    <>
      <KeyFigures view={view} />
      {/* One column on a phone, in this order; two on a wide screen. */}
      <div className="report-columns">
        <div>
          <Problems view={view} hide={hide} />
          <Help view={view} />
          <Strengths view={view} />
          <Scenarios view={view} />
        </div>
        <div>
          <Holdings view={view} />
          <Distribution view={view} />
          <Areas view={view} />
          <Details view={view} hide={hide} />
        </div>
      </div>
    </>
  );
}

function Strengths({ view }: { view: View }) {
  if (!view.strengths.length) return null;
  return (
    <section aria-labelledby="report-strengths">
      <h2 id="report-strengths">{t('report.puntos_fuertes')}</h2>
      <ul className="report-strengths">
        {view.strengths.map((s) => (
          <li key={s.id}>{s.text}</li>
        ))}
      </ul>
    </section>
  );
}

function Scenarios({ view }: { view: View }) {
  if (!view.scenarios.length) return null;
  return (
    <section aria-labelledby="report-scenarios">
      <h2 id="report-scenarios">{t('report.simulaciones')}</h2>
      <p className="app-muted">
        {t('report.son_calculos_orientativos_no_predicciones')}
      </p>
      <ul className="report-scenarios">
        {view.scenarios.map((s) => (
          <li key={s.id}>
            <h3>{s.title}</h3>
            <p>{s.text.replace(/^Simulación: /, '')}</p>
            <details>
              <summary>
                {t('report.que_se_supone')}
                <span className="app-sr-only">: {s.title}</span>
              </summary>
              <p>{s.assumption}</p>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
