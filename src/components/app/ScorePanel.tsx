import { localised, msg, t } from '../../lib/i18n';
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

const dimensionNames: Record<DimensionId, string> = localised({
  balance: msg('score_panel.margen_de_cada_mes'),
  liquidity: msg('score_panel.dinero_disponible_para_imprevistos'),
  debt: msg('score_panel.peso_de_las_cuotas'),
  stability: msg('score_panel.estabilidad_de_los_ingresos'),
});

const dimensionHelp: Record<DimensionId, string> = localised({
  balance: msg('score_panel.lo_que_queda_de_los'),
  liquidity: msg('score_panel.meses_de_gastos_esenciales_y'),
  debt: msg('score_panel.parte_de_los_ingresos_que'),
  stability: msg('score_panel.si_un_mes_flojo_seguiria'),
});

/** What is certain and what only may happen are worded apart. */
const warningTexts: Record<WarningId, [sure: string, possible: string]> =
  localised({
    distress: [
      msg('score_panel.hay_un_embargo_desahucio_o'),
      msg('score_panel.puede_haber_un_proceso_por'),
    ],
    arrears: [
      msg('score_panel.hay_pagos_atrasados'),
      msg('score_panel.puede_haber_pagos_atrasados'),
    ],
    uncovered: [
      msg('score_panel.los_ingresos_no_cubren_los'),
      msg('score_panel.los_ingresos_podrian_no_cubrir'),
    ],
    upcoming: [
      msg('score_panel.los_pagos_grandes_de_los'),
      msg('score_panel.los_pagos_grandes_de_los_2'),
    ],
    deficit: [
      msg('score_panel.cada_mes_sale_mas_dinero'),
      msg('score_panel.puede_que_cada_mes_salga'),
    ],
    cushion: [
      msg('score_panel.el_dinero_disponible_cubre_menos'),
      msg('score_panel.el_dinero_disponible_podria_cubrir'),
    ],
    low_month: [
      msg('score_panel.algun_mes_los_ingresos_no'),
      msg('score_panel.algun_mes_los_ingresos_podrian'),
    ],
  });

const missingTexts: Record<string, string> = localised({
  income: msg('score_panel.los_ingresos'),
  outgoings: msg('score_panel.todos_los_gastos_y_cuotas'),
  instalments: msg('score_panel.las_cuotas_de_las_deudas'),
  essentials: msg('score_panel.que_gastos_son_esenciales_y'),
  cash: msg('score_panel.el_dinero_disponible'),
  upcoming: msg('score_panel.los_pagos_grandes_de_los_3'),
  arrears: msg('score_panel.si_hay_pagos_atrasados'),
  lowest_income: msg('score_panel.cuanto_entra_en_los_meses'),
  inconsistent_figures: msg('score_panel.revisar_las_cifras_que_no'),
  wide_range: msg('score_panel.afinar_las_cifras_aproximadas_con'),
});

const confidenceTexts = localised({
  high: msg('score_panel.alta_cifras_exactas_y_coherentes'),
  medium: msg('score_panel.media_hay_cifras_aproximadas_o'),
} as const);

const limitationTexts = localised({
  no_future_guarantee: msg('score_panel.describe_el_momento_actual_no'),
  members_not_assessed: msg('score_panel.valora_las_cuentas_del_hogar'),
} as const);

const number = ({ min, max }: Range) =>
  min === max ? `${min}` : t('score_panel.de_a', min, max);

/** Said next to the band, so that savings never make it read as fine. */
const flags: Partial<Record<WarningId, string>> = localised({
  distress: msg('score_panel.con_un_proceso_por_deudas'),
  arrears: msg('score_panel.con_pagos_atrasados'),
  uncovered: msg('score_panel.sin_cubrir_lo_imprescindible'),
  upcoming: msg('score_panel.con_pagos_proximos_sin_cubrir'),
  deficit: msg('score_panel.con_deficit_cada_mes'),
});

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
  return open && score >= 80
    ? t('score_panel.con_avisos_por_confirmar', band)
    : band;
}

const tone = (score: number, alert: boolean) =>
  alert || score < 40 ? 'bad' : score < 80 ? 'mid' : 'good';

const pointsText = (n: number) =>
  t(n === 1 ? 'common.punto' : 'common.puntos', n);
const upTo = ({ min, max }: Range) =>
  min === max
    ? pointsText(max)
    : t('score_panel.entre_y', min, pointsText(max));

function Warnings({ items }: { items: Warning[] }) {
  if (!items.length) return null;
  return (
    <div className="score-warnings">
      <h3>{t('score_panel.avisos_importantes')}</h3>
      <ul>
        {items.map((w) => (
          <li key={w.id} data-critical={w.critical && w.confirmed}>
            <strong>
              {w.confirmed
                ? t('score_panel.confirmado')
                : t('score_panel.posible')}
              :
            </strong>{' '}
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
          <h3>{t('score_panel.lo_que_suma')}</h3>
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
          <h3>{t('score_panel.lo_que_falta_para_llegar')}</h3>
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
        <summary>{t('score_panel.resultado_por_areas')}</summary>
        <dl className="report-evidence">
          {score.dimensions.map((d) => (
            <div key={d.id}>
              <dt>{dimensionNames[d.id]}</dt>
              <dd>
                {d.points
                  ? t('common.sobre_100', number(d.points))
                  : t('score_panel.faltan_datos')}
              </dd>
              <dd className="app-muted">{dimensionHelp[d.id]}</dd>
            </div>
          ))}
        </dl>
      </details>
      <details>
        <summary>{t('score_panel.como_se_calcula')}</summary>
        <p>
          {t('score_panel.se_parte_de_dos_areas')}
          {PARAMS.weights.balance}{' '}
          {t('score_panel.partes_y_el_dinero_disponible')}
          {PARAMS.weights.liquidity}
          {t('score_panel.partes_las_cuotas_pueden_restar')}
          {PARAMS.weights.debt}
          {t('score_panel.puntos_y_los_ingresos_inestables')}
          {PARAMS.weights.stability}
          {t('score_panel.no_tener_deudas_no_suma')}
        </p>
        <p>{t('score_panel.los_pagos_atrasados_un_proceso')}</p>
        <p>{t('score_panel.situacion_de_0_a_39')}</p>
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
          ? t('score_panel.salud_financiera_del_hogar')
          : t('score_panel.tu_salud_financiera')}
      </h2>
      <p className="score-preview">
        {t('score_panel.vista_previa_experimental_la_metodologia')}
      </p>
      {/* Before the number: they hold whatever it says. */}
      <Warnings items={score.warnings} />
      {value ? (
        <>
          <p className="score-value">
            <strong>{number(value)}</strong>{' '}
            <span>{t('score_panel.sobre_100')}</span>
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
            {t('score_panel.situacion_nombre_provisional')}{' '}
            <strong>{situation(value.min, score.warnings)}</strong>
          </p>
          <p>
            {t('score_panel.confianza')}
            {confidenceTexts[score.confidence!]}
          </p>
        </>
      ) : (
        <>
          <p>
            <strong>{t('score_panel.todavia_no_podemos_calcular_la')}</strong>
            {t('score_panel.falta')}
          </p>
          <ul>
            {[...new Set(score.missing)].map((m) => (
              <li key={m}>{missingTexts[m] ?? m}</li>
            ))}
          </ul>
          <p className="app-muted">{t('score_panel.lo_que_no_sabemos_no')}</p>
        </>
      )}
      {value && <Factors score={score} />}
      <Explanation score={score} />
      <ul className="app-muted score-limits">
        {score.limitations.map((l) => (
          <li key={l}>{limitationTexts[l]}</li>
        ))}
        <li>{t('score_panel.depender_de_un_solo_ingreso')}</li>
        <li>{t('score_panel.no_mide_tu_solvencia_para')}</li>
      </ul>
      <button type="button" className="app-secondary" onClick={onPlan}>
        {t('score_panel.ir_al_plan_de_mejora')}
      </button>
    </section>
  );
}
