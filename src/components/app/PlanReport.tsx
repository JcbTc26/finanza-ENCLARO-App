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

const coverage = {
  covers: 'Por sí sola cubriría lo que falta cada mes.',
  depends: 'Podría cubrir lo que falta o no, según la cifra final.',
  not_enough: 'Por sí sola no cubre lo que falta cada mes.',
  unknown: 'No sabemos si cubriría lo que falta.',
} as const;

/** Habits are personal: with more people at home they stay folded away. */
const habits = ['H1', 'H3'];
const SHOWN = 3;

const upTo = (r: Range) =>
  r.min === 0 && r.max > 0 ? `hasta ${formatEuros(r.max)}` : euros(r);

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

function Impact({ proposal }: { proposal: Proposal }) {
  const { impact, impactNote, coversGap } = proposal;
  if (!impact && !impactNote && !coversGap) return null;
  return (
    <div className="report-impact">
      {impact && (
        <p>
          {impact.state === 'declared'
            ? 'Según indicas, se puede cambiar. Aún no es un ahorro conseguido:'
            : 'Estimación hipotética, no garantizada:'}{' '}
          <strong>
            {upTo(impact.monthly)} al mes, {upTo(impact.annual)} al año.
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
        {proposal.optional && <span className="app-muted"> (opcional)</span>}
      </h4>
      <p>{proposal.text}</p>
      <p>
        <strong>Objetivo:</strong> {proposal.objective}
      </p>
      <Impact proposal={proposal} />
      <details>
        <summary>
          Cómo hacerlo y qué tener en cuenta
          <span className="app-sr-only">: {proposal.title}</span>
        </summary>
        <List title="Qué puedes hacer" items={proposal.options} />
        <List
          title="Sabrás que está hecho cuando"
          items={proposal.completion}
        />
        <List title="Condiciones" items={proposal.conditions} />
        <List title="Riesgos y posibles costes" items={proposal.risks} />
        <List title="Alternativas" items={proposal.alternatives} />
        <List title="Datos que faltan" items={proposal.missing} />
        <List title="Por qué te lo proponemos" items={proposal.basis} />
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
      <summary>Cómo se leen tus gastos</summary>
      {reasons.length > 0 && <p>{reasons.join(' ')}</p>}
      <ul className="report-list">
        {items.map((i) => (
          <li key={i.id} data-class={i.class}>
            <h3>{i.label}</h3>
            <p>
              <strong>{classLabel(i.class, pressure)}</strong>
              {i.amount && ` · ${euros(i.amount)} al mes`}
              {(!i.additive || i.within) && ' (incluido en otro gasto)'}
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
        Tu situación actual
      </h2>
      <p className="plan-goal">{view.situation.headline}</p>
      {(margin?.amount || covered?.months) && (
        <dl className="report-figures report-tiles">
          {margin?.amount && (
            <div className="report-figure">
              <dt>Margen al mes</dt>
              <dd>
                <strong>
                  <Amount range={margin.amount} />
                </strong>
              </dd>
            </div>
          )}
          {covered?.months && (
            <div className="report-figure">
              <dt>El dinero disponible cubre</dt>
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
    (p) => hide && habits.includes(p.strategy),
  );
  const open = plan.proposals.filter((p) => !personal.includes(p));
  const main = open.filter((p) => !p.optional);
  const first = (main.length ? main : open).slice(0, SHOWN);
  const rest = open.filter((p) => !first.includes(p));
  const [, ...notes] = plan.summary;

  return (
    <>
      <p className="app-muted">
        {plan.notices[0]} No la ha revisado un profesional.
      </p>
      <Situation view={view} />

      <section aria-labelledby="plan-goal">
        <h2 id="plan-goal">Objetivo principal</h2>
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
          <h2 id="plan-priorities">Tus prioridades</h2>
          <Stages items={first} />
          {rest.length > 0 && (
            <details className="report-more">
              <summary>Más estrategias ({rest.length})</summary>
              <Stages items={rest} />
            </details>
          )}
          {personal.length > 0 && (
            <details>
              <summary>Ver algo que es solo sobre ti</summary>
              <p className="app-muted">
                En un dispositivo compartido, otra persona podría verlo.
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
          <summary>Lo que se deja para más adelante</summary>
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
          <h2 id="plan-help">Dónde pedir ayuda</h2>
          <ul className="report-help">
            {plan.resources.map((r) => (
              <li key={r.id}>
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.organisation}
                  <span className="app-sr-only">
                    {' '}
                    (se abre en otra pestaña)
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
        <h2 id="plan-limits">Alcance y límites</h2>
        <ul className="app-muted">
          <li>Es orientación educativa, calculada a fecha de hoy.</li>
          <li>No recomienda productos financieros ni inversiones.</li>
          {plan.notices.slice(1).map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
