import { localised, msg, t } from '../../lib/i18n';
import { euros } from '../../lib/detection/base';
import {
  classLabel,
  reducibilityLabels,
  type SpendingAnalysis,
} from '../../lib/detection/spending';
import { monthsText } from '../../lib/diagnosis/insights';
import { urgencyLabels, type View } from '../../lib/diagnosis/types';
import {
  stageLabels,
  type PlanView,
  type Proposal,
  type Stage,
} from '../../lib/plan/types';
import { formatEuros, type Range } from '../../lib/questionnaire/money';
import { Amount } from './Amount';
import { Simulations } from './PlanSimulations';

/*
 * One view of a P05.2 plan. It only arranges: order, texts, figures and
 * conditions all come from the engine.
 */

const coverage = localised({
  covers: msg('plan_report.por_si_sola_cubriria_lo'),
  depends: msg('plan_report.podria_cubrir_lo_que_falta'),
  not_enough: msg('plan_report.por_si_sola_no_cubre'),
  unknown: msg('plan_report.no_sabemos_si_cubriria_lo'),
} as const);

/** Habits are personal: with more people at home they stay folded away. */
export const habitStrategies = ['H1', 'H3'];
const SHOWN = 3;

const upTo = (r: Range) =>
  r.min === 0 && r.max > 0
    ? t('plan_report.hasta', formatEuros(r.max))
    : euros(r);

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <>
      <h4>{title}</h4>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  );
}

export function PlanImpactBlock({ proposal }: { proposal: Proposal }) {
  const { impact, impactNote, coversGap } = proposal;
  if (!impact && !impactNote && !coversGap) return null;
  return (
    <div className="report-impact">
      {impact && (
        <p>
          {impact.state === 'declared'
            ? t('plan_report.segun_indicas_se_puede_cambiar')
            : t('plan_report.estimacion_hipotetica_no_garantizada')}{' '}
          <strong>
            {upTo(impact.monthly)}
            {t('plan_report.al_mes')}
            {upTo(impact.annual)}
            {t('plan_report.al_ano')}
          </strong>
        </p>
      )}
      {impactNote && <p>{impactNote}</p>}
      {coversGap && <p>{coverage[coversGap]}</p>}
    </div>
  );
}

function Strategy({ proposal }: { proposal: Proposal }) {
  return (
    <li
      className="plan-step"
      data-strategy={proposal.strategy}
      data-urgent={proposal.urgency === 'immediate'}
    >
      {proposal.urgency === 'immediate' && (
        <p className="report-problem__tag">{urgencyLabels.immediate}</p>
      )}
      <h4>
        {proposal.title}
        {proposal.optional && (
          <span className="app-muted">{t('plan_report.opcional')}</span>
        )}
      </h4>
      <p>{proposal.text}</p>
      <p>
        <strong>{t('plan_report.objetivo')}</strong> {proposal.objective}
      </p>
      <PlanImpactBlock proposal={proposal} />
      <details>
        <summary>
          {t('plan_report.como_hacerlo_y_que_tener')}
          <span className="app-sr-only">: {proposal.title}</span>
        </summary>
        <List
          title={t('plan_report.que_puedes_hacer')}
          items={proposal.options}
        />
        <List
          title={t('plan_report.sabras_que_esta_hecho_cuando')}
          items={proposal.completion}
        />
        <List
          title={t('plan_report.condiciones')}
          items={proposal.conditions}
        />
        <List
          title={t('plan_report.riesgos_y_posibles_costes')}
          items={proposal.risks}
        />
        <List
          title={t('plan_report.alternativas')}
          items={proposal.alternatives}
        />
        <List
          title={t('plan_report.datos_que_faltan')}
          items={proposal.missing}
        />
        <List
          title={t('plan_report.por_que_te_lo_proponemos')}
          items={proposal.basis}
        />
      </details>
    </li>
  );
}

/** Grouped under its stage; stages without anything do not appear. */
function Stages({ items }: { items: Proposal[] }) {
  return (Object.keys(stageLabels) as Stage[]).map((stage) => {
    const list = items.filter((p) => p.stage === stage);
    if (!list.length) return null;
    return (
      <div key={stage}>
        <h3 className="plan-stage">{stageLabels[stage]}</h3>
        <ol className="report-list">
          {list.map((p) => (
            <Strategy key={p.id} proposal={p} />
          ))}
        </ol>
      </div>
    );
  });
}

/** Which expense, how it is read and why. Amounts inside others are marked. */
function Spending({ spending }: { spending: SpendingAnalysis }) {
  const { items, reasons, pressure } = spending;
  if (!items.length) return null;
  return (
    <details className="report-more" data-spending>
      <summary>{t('plan_report.como_se_leen_tus_gastos')}</summary>
      {reasons.length > 0 && <p>{reasons.join(' ')}</p>}
      <ul className="report-list">
        {items.map((i) => (
          <li key={i.id} data-class={i.class}>
            <h3>{i.label}</h3>
            <p>
              <strong>{classLabel(i.class, pressure)}</strong>
              {i.amount && t('plan_report.al_mes_2', euros(i.amount))}
              {(!i.additive || i.within) &&
                t('plan_report.incluido_en_otro_gasto')}
            </p>
            <p>{i.why}</p>
            <p className="app-muted">{reducibilityLabels[i.reducibility]}.</p>
            {i.reducibility !== 'protected' && i.alternatives.length > 0 && (
              <ul>
                {i.alternatives.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Situation({ view }: { view: View }) {
  const figure = (id: string) => view.figures.find((f) => f.id === id);
  const margin = figure('monthly_margin');
  const covered = figure('emergency_coverage');
  return (
    <section aria-labelledby="plan-now">
      <h2 id="plan-now" className="app-sr-only">
        {t('plan_report.tu_situacion_actual')}
      </h2>
      <p className="plan-goal">{view.situation.headline}</p>
      {(margin?.amount || covered?.months) && (
        <dl className="report-figures report-tiles">
          {margin?.amount && (
            <div className="report-figure">
              <dt>{t('plan_report.margen_al_mes')}</dt>
              <dd>
                <strong>
                  <Amount range={margin.amount} />
                </strong>
              </dd>
            </div>
          )}
          {covered?.months && (
            <div className="report-figure">
              <dt>{t('plan_report.el_dinero_disponible_cubre')}</dt>
              <dd>
                <strong>
                  <span className="app-amount">
                    {monthsText(covered.months)}
                  </span>
                </strong>
              </dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}

export function PlanReport({
  plan,
  view,
  hide,
}: {
  plan: PlanView;
  view: View;
  hide: boolean;
}) {
  const personal = plan.proposals.filter(
    (p) => hide && habitStrategies.includes(p.strategy),
  );
  const open = plan.proposals.filter((p) => !personal.includes(p));
  const main = open.filter((p) => !p.optional);
  const first = (main.length ? main : open).slice(0, SHOWN);
  const rest = open.filter((p) => !first.includes(p));
  const [, ...notes] = plan.summary;

  return (
    <>
      <p className="app-muted">
        {plan.notices[0]}
        {t('plan_report.no_la_ha_revisado_un')}
      </p>
      <Situation view={view} />

      <section aria-labelledby="plan-goal">
        <h2 id="plan-goal">{t('plan_report.objetivo_principal')}</h2>
        {first[0] ? (
          <p className="plan-goal">{first[0].objective}</p>
        ) : (
          plan.summary.map((s) => <p key={s}>{s}</p>)
        )}
        {notes.map((s) => (
          <p key={s}>{s}</p>
        ))}
      </section>

      {first.length > 0 && (
        <section aria-labelledby="plan-priorities">
          <h2 id="plan-priorities">{t('plan_report.tus_prioridades')}</h2>
          <Stages items={first} />
          {rest.length > 0 && (
            <details className="report-more">
              <summary>
                {t('plan_report.mas_estrategias')}
                {rest.length})
              </summary>
              <Stages items={rest} />
            </details>
          )}
          {personal.length > 0 && (
            <details>
              <summary>{t('plan_report.ver_algo_que_es_solo')}</summary>
              <p className="app-muted">
                {t('plan_report.en_un_dispositivo_compartido_otra')}
              </p>
              <Stages items={personal} />
            </details>
          )}
        </section>
      )}

      <Spending spending={plan.spending} />

      <Simulations view={plan} />

      {plan.deferred.length > 0 && (
        <details className="report-more">
          <summary>{t('plan_report.lo_que_se_deja_para')}</summary>
          <ul>
            {plan.deferred.map((d) => (
              <li key={d.strategy}>
                <strong>{d.title}.</strong> {d.text}
              </li>
            ))}
          </ul>
        </details>
      )}

      {plan.resources.length > 0 && (
        <section aria-labelledby="plan-help">
          <h2 id="plan-help">{t('plan_report.donde_pedir_ayuda')}</h2>
          <ul className="report-help">
            {plan.resources.map((r) => (
              <li key={r.id}>
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.organisation}
                  <span className="app-sr-only">
                    {' '}
                    {t('plan_report.se_abre_en_otra_pestana')}
                  </span>
                </a>
                <p className="app-muted">
                  {r.summary} {r.eligibility}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="plan-limits">
        <h2 id="plan-limits">{t('plan_report.alcance_y_limites')}</h2>
        <ul className="app-muted">
          <li>{t('plan_report.es_orientacion_educativa_calculada_a')}</li>
          <li>{t('plan_report.no_recomienda_productos_financieros_ni')}</li>
          {plan.notices.slice(1).map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
