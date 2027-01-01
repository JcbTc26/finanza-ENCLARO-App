import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { classLabel, reducibilityLabels } from '../../lib/detection/spending';
import { euros } from '../../lib/detection/base';
import { monthsText } from '../../lib/diagnosis/insights';
import {
  severityLabels,
  urgencyLabels,
  type Flow,
  type View,
} from '../../lib/diagnosis/types';
import { intlTag } from '../../lib/i18n/locale';
import { copyrightYears, developer } from '../../lib/about';
import { t } from '../../lib/i18n';
import { stageLabels, type PlanView, type Stage } from '../../lib/plan/types';
import type {
  Calculation,
  Outcome,
} from '../../lib/questionnaire/calculations';
import type { Range } from '../../lib/questionnaire/money';
import { Amount } from './Amount';
import { habitStrategies, PlanImpactBlock } from './PlanReport';
import { Impact, limitTexts } from './Report';
import '../../styles/print.css';

/*
 * REPORT-01: the assessment as an A4 document, saved as PDF with the browser's
 * own print dialog. No library and no server: the page never leaves the device.
 *
 * It only arranges what the diagnosis and plan of the view on screen already
 * say. It never reads the answers, so it cannot show more than that view may:
 * the shareable view stays free of personal answers because its data is.
 * Disabled features (score, readiness, support) are not read at all.
 */

export interface PrintReportProps {
  view: View;
  plan: PlanView;
  calculation: Calculation;
  /** «Your assessment», «Your household assessment»… */
  title: string;
  /** Empty in a view meant to be shared. */
  name: string;
  /** With other adults at home, habits stay out of a file that can travel. */
  hide: boolean;
  /** Declared figures that disagree. Empty in a view meant to be shared. */
  contradictions: string[];
  /** Incremented by each download request. */
  request: number;
}

const value = (outcome: Outcome) =>
  outcome.status === 'complete' ? outcome.value : null;

const missing = () => (
  <span className="pdf-missing">{t('report.faltan_datos')}</span>
);

const amount = (range: Range | null | undefined) =>
  range ? <Amount range={range} /> : missing();

function Summary({
  view,
  calculation,
}: Pick<PrintReportProps, 'view' | 'calculation'>) {
  const { income, out } = view.distribution;
  const figure = (id: string) => view.figures.find((f) => f.id === id);
  const margin = figure('monthly_margin');
  const covered = figure('emergency_coverage');
  const flows: [string, Flow | null][] = [
    [t('report.ingresos_netos'), income],
    [t('report.gastos_y_cuotas'), out],
    [
      t('report.margen_mensual'),
      margin?.amount && margin.annual
        ? { amount: margin.amount, annual: margin.annual }
        : null,
    ],
  ];
  const netWorth = figure('net_worth');
  // Assets and debts are only listed where the view itself shows net worth.
  const holdings = netWorth ? calculation[view.perspective] : null;
  const rows: [string, Range | null | undefined][] = [
    [t('pdf.available'), figure('available_cash')?.amount],
    [t('pdf.assets'), holdings && value(holdings.assets)],
    [t('pdf.liabilities'), holdings && value(holdings.liabilities)],
    [t('pdf.net_worth'), netWorth?.amount],
  ];
  return (
    <section>
      <h2>{t('pdf.summary')}</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">{t('pdf.concept')}</th>
            <th scope="col">{t('pdf.monthly')}</th>
            <th scope="col">{t('pdf.annual')}</th>
          </tr>
        </thead>
        <tbody>
          {flows.map(([label, flow]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{amount(flow?.amount)}</td>
              <td>{amount(flow?.annual)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table>
        <tbody>
          <tr>
            <th scope="row">{t('report.el_dinero_disponible_cubre')}</th>
            <td>
              {covered?.months
                ? `${monthsText(covered.months)} ${t('report.de_gastos_esenciales_y_cuotas')}`
                : missing()}
            </td>
          </tr>
          {rows.map(([label, range]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{amount(range)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {margin?.note && <p className="pdf-muted">{margin.note}</p>}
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
    </section>
  );
}

function Problems({ view }: { view: View }) {
  return (
    <section>
      <h2>{t('pdf.problems')}</h2>
      {view.problems.length === 0 ? (
        <p>{t('report.no_vemos_problemas_en_lo')}</p>
      ) : (
        <ol>
          {view.problems.map((p) => (
            <li key={p.id} className="pdf-item">
              <h3>{p.title}</h3>
              <p className="pdf-muted">
                {urgencyLabels[p.urgency]}
                {p.severity && ` · ${severityLabels[p.severity]}`}
              </p>
              {!p.confirmed && (
                <p className="pdf-muted">{t('report.es_una_senal_no_esta')}</p>
              )}
              <p>{p.statements[0]?.text}</p>
              <p>
                <strong>{t('report.por_que_importa')}</strong> {p.why}
              </p>
              <Impact problem={p} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Plan({ plan, hide }: { plan: PlanView; hide: boolean }) {
  const proposals = plan.proposals.filter(
    (p) => !(hide && habitStrategies.includes(p.strategy)),
  );
  if (!proposals.length) return null;
  return (
    <section>
      <h2>{t('pdf.plan')}</h2>
      {(Object.keys(stageLabels) as Stage[]).map((stage) => {
        const list = proposals.filter((p) => p.stage === stage);
        if (!list.length) return null;
        return (
          <div key={stage}>
            <h3 className="pdf-stage">{stageLabels[stage]}</h3>
            <ol>
              {list.map((p) => (
                <li key={p.id} className="pdf-item">
                  <h4>
                    {p.title}
                    {p.optional && ` ${t('plan_report.opcional')}`}
                  </h4>
                  <p>{p.text}</p>
                  <p>
                    <strong>{t('plan_report.objetivo')}</strong> {p.objective}
                  </p>
                  <PlanImpactBlock proposal={p} />
                  {[
                    [t('plan_report.que_puedes_hacer'), p.options] as const,
                    [
                      t('plan_report.riesgos_y_posibles_costes'),
                      p.risks,
                    ] as const,
                  ].map(
                    ([label, items]) =>
                      items.length > 0 && (
                        <p key={label}>
                          <strong>{label}:</strong> {items.join(' ')}
                        </p>
                      ),
                  )}
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </section>
  );
}

/** Spending with some room, then the automatic what-ifs. */
function Opportunities({ view, plan }: { view: View; plan: PlanView }) {
  const { items, pressure } = plan.spending;
  const spending = items.filter(
    (i) => i.amount && ['confirmed', 'potential'].includes(i.reducibility),
  );
  return (
    <>
      {spending.length > 0 && (
        <section>
          <h2>{t('pdf.opportunities')}</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">{t('pdf.expense')}</th>
                <th scope="col">{t('pdf.monthly')}</th>
              </tr>
            </thead>
            <tbody>
              {spending.map((i) => (
                <tr key={i.id}>
                  <th scope="row">
                    {i.label}
                    <span className="pdf-muted">
                      {classLabel(i.class, pressure)}.{' '}
                      {reducibilityLabels[i.reducibility]}.
                      {(!i.additive || i.within) &&
                        ` ${t('plan_report.incluido_en_otro_gasto')}`}
                    </span>
                  </th>
                  <td>{amount(i.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="pdf-muted">{t('pdf.not_a_saving')}</p>
        </section>
      )}
      {view.scenarios.length > 0 && (
        <section>
          <h2>{t('report.simulaciones')}</h2>
          <p className="pdf-muted">
            {t('report.son_calculos_orientativos_no_predicciones')}{' '}
            {t('pdf.typed_simulations')}
          </p>
          <ul>
            {view.scenarios.map((s) => (
              <li key={s.id} className="pdf-item">
                <h3>{s.title}</h3>
                <p>{s.text.replace(/^Simulación: /, '')}</p>
                <p className="pdf-muted">{s.assumption}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function ReportDocument(props: PrintReportProps) {
  const { view, plan, title, name, hide, contradictions } = props;
  const statements = view.situation.statements.filter(
    (s) => s.role !== 'missing' && !(hide && s.sensitive),
  );
  const help = [
    ...new Map(
      [...view.resources, ...plan.resources].map((r) => [r.id, r]),
    ).values(),
  ];
  const limits = [
    ...new Set([
      ...view.missing.map((s) => s.text),
      ...limitTexts(view),
      ...view.notices,
      ...plan.notices,
    ]),
  ];
  return (
    <>
      <header>
        <img src="/brand/enclaro-logo-horizontal-compact.svg" alt="ENCLARO" />
        <div>
          <p>{t('pdf.report')}</p>
          <p className="pdf-muted">
            {t(
              'pdf.date',
              new Date().toLocaleDateString(intlTag(), {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }),
            )}
          </p>
        </div>
      </header>
      <p className="pdf-muted">
        {title}
        {name && ` · ${name}`}
      </p>
      <h1>{view.situation.headline}</h1>
      {statements.map((s) => (
        <p key={s.text}>{s.text}</p>
      ))}
      <p className="pdf-warning">{t('pdf.sensitive')}</p>
      {contradictions.length > 0 && (
        <div className="pdf-warning">
          <p>
            <strong>{t('unresolved.datos_que_no_coinciden')}.</strong>{' '}
            {t('unresolved.mientras_no_se_aclaren_no')}
          </p>
          <ul>
            {contradictions.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}
      <Summary view={view} calculation={props.calculation} />
      <Problems view={view} />
      {view.strengths.length > 0 && (
        <section>
          <h2>{t('report.puntos_fuertes')}</h2>
          <ul>
            {view.strengths.map((s) => (
              <li key={s.id}>{s.text}</li>
            ))}
          </ul>
        </section>
      )}
      <Plan plan={plan} hide={hide} />
      <Opportunities view={view} plan={plan} />
      {help.length > 0 && (
        <section>
          <h2>{t('report.donde_pedir_ayuda')}</h2>
          <ul>
            {help.map((r) => (
              <li key={r.id} className="pdf-item">
                {r.organisation}
                <span className="pdf-url">{r.url}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="pdf-limits">
        <h2>{t('pdf.limits')}</h2>
        <ul>
          {limits.map((text) => (
            <li key={text}>{text}</li>
          ))}
          <li>{t('plan_report.es_orientacion_educativa_calculada_a')}</li>
          <li>{t('plan_report.no_recomienda_productos_financieros_ni')}</li>
          <li>{t('pdf.not_reviewed')}</li>
        </ul>
        {/* IP-01: over ENCLARO and its texts, not over the person's figures. */}
        <p>
          ENCLARO © {copyrightYears(new Date().getFullYear())} {developer.name}.{' '}
          {t('legal.rights')}
        </p>
      </section>
    </>
  );
}

/**
 * Mounted only after a download is asked for, then kept: Chrome on Android
 * builds the pages after `print()` returns, so removing it would leave a blank
 * file. It is outside the app tree so that printing can hide everything else.
 */
export function PrintReport(props: PrintReportProps) {
  const root = useRef<HTMLDivElement>(null);
  const { request } = props;

  useEffect(() => {
    let cancelled = false;
    const print = async () => {
      // The logo and fonts must be ready, or the first page prints without.
      await Promise.all([
        document.fonts.ready,
        ...[...root.current!.querySelectorAll('img')].map((image) =>
          image.decode().catch(() => undefined),
        ),
      ]);
      if (cancelled) return;
      // The title is the suggested file name: a date, never the person's name.
      const title = document.title;
      const day = new Date().toLocaleDateString('sv-SE');
      document.title = t('pdf.file', day);
      window.addEventListener('afterprint', () => (document.title = title), {
        once: true,
      });
      window.print();
    };
    void print();
    return () => {
      cancelled = true;
    };
  }, [request]);

  return createPortal(
    <div className="pdf" ref={root}>
      <ReportDocument {...props} />
    </div>,
    document.body,
  );
}
