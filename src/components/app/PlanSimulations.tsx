import { localDecimal } from '../../lib/i18n/decimal';
import { useCurrentLocale } from '../../lib/i18n/useLocale';
import { localised, msg, t, type MessageId } from '../../lib/i18n';
import { useEffect, useState, type FormEvent } from 'react';
import { euros } from '../../lib/detection/base';
import type { SpendingItem } from '../../lib/detection/spending';
import { monthsText } from '../../lib/diagnosis/insights';
import {
  compareMethods,
  compareOffer,
  payExtra,
  type DebtTerms,
} from '../../lib/plan/debt';
import {
  buildLiquidity,
  changeHousing,
  changeVehicle,
  combine,
  improveIncome,
  reduceSpending,
  type LiquiditySimulation,
  type Simulation,
} from '../../lib/plan/simulate';
import type { PlanDebt, PlanView, SimulationId } from '../../lib/plan/types';
import {
  formatEuros,
  parseAmount,
  type Range,
} from '../../lib/questionnaire/money';

/*
 * Forms over the P05.2 simulations. They only read what is typed and print what
 * the engine returns. Nothing typed here touches the answers or is stored.
 */

/** `percent` and `money` are both read in hundredths; `count` is whole. */
interface Field {
  name: string;
  label: string;
  type?: 'percent' | 'count';
  optional?: boolean;
  initial?: number | null;
  detail?: string;
}

type Values = Record<string, number | undefined>;

interface Outcome {
  lines: [string, string][];
  warnings: string[];
  assumptions: string[];
  /** Set when it can be added to other simulations. */
  simulation?: Simulation;
}

const signed = ({ min, max }: Range) =>
  min === max
    ? formatEuros(min)
    : t('plan_simulations.entre_y', formatEuros(min), formatEuros(max));

const span = (r: Range) =>
  r.min === r.max ? `${r.min}` : t('plan_simulations.entre_y', r.min, r.max);

const text = (value: number) => (value / 100).toFixed(2).replace('.', ',');

/**
 * Money put aside is not money lost: free margin, monthly saving and what it
 * adds up to are shown apart from any change in spending or income.
 */
function saving(view: PlanView, result: Simulation, aside: number): Outcome {
  const { margin } = view.baseline;
  const other = {
    min: result.change!.min + aside,
    max: result.change!.max + aside,
  };
  const lines: [string, string][] = [];
  if (margin) lines.push([t('saving.margin_today'), signed(margin)]);
  if (other.min || other.max)
    lines.push([t('saving.other_change'), signed(other)]);
  lines.push([t('saving.set_aside'), formatEuros(aside)]);
  if (result.margin)
    lines.push([t('saving.free_after'), signed(result.margin)]);
  lines.push([t('saving.accumulated'), formatEuros(aside * 12)]);
  return {
    lines,
    warnings: result.warnings,
    assumptions: [...result.assumptions, t('saving.not_spent')],
    simulation: result,
  };
}

/** What changes in the month, next to what is true today. */
function monthly(view: PlanView, result: Simulation): Outcome {
  if (result.status !== 'ok') {
    return { lines: [], warnings: result.warnings, assumptions: [] };
  }
  const { margin } = view.baseline;
  const change = result.change!;
  const lines: [string, string][] = [];
  if (result.setAside) return saving(view, result, result.setAside);
  if (margin)
    lines.push([t('plan_simulations.hoy_margen_mensual_real'), signed(margin)]);
  if (result.margin) {
    lines.push([
      t('plan_simulations.en_la_simulacion_margen_mensual'),
      signed(result.margin),
    ]);
  }
  lines.push(
    [t('plan_simulations.diferencia_al_mes'), signed(change)],
    [
      t('plan_simulations.diferencia_al_ano'),
      signed({ min: change.min * 12, max: change.max * 12 }),
    ],
  );
  return {
    lines,
    warnings: result.warnings,
    assumptions: result.assumptions,
    simulation: result,
  };
}

const payback = (r: Range | null, oneOff: number | undefined) =>
  !oneOff
    ? []
    : ([
        [
          t('plan_simulations.recuperar_el_coste_del_cambio'),
          r
            ? t('common.meses', span(r))
            : t('plan_simulations.no_se_recupera_con_estas'),
        ],
      ] as [string, string][]);

function Form(props: {
  id: string;
  fields: Field[];
  run: (values: Values) => Outcome;
  onResult: (outcome: Outcome | null) => void;
  choice?: React.ReactNode;
}) {
  const { id, fields, run, onResult, choice } = props;
  const [typed, setTyped] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields.map((f) => [f.name, f.initial ? text(f.initial) : '']),
    ),
  );
  const [errors, setErrors] = useState<Record<string, MessageId>>({});
  // The figures last simulated, not the sentences: those are formed on each
  // render and so follow the language.
  const [ran, setRan] = useState<Values | null>(null);
  const outcome = ran ? run(ran) : null;
  const locale = useCurrentLocale();

  const show = (next: Values | null) => {
    setRan(next);
    onResult(next ? run(next) : null);
  };
  // The combined total keeps what each form reported: report it again.
  useEffect(() => {
    if (ran) onResult(run(ran));
  }, [locale]); // only a language change needs it

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values: Values = {};
    const wrong: Record<string, MessageId> = {};
    for (const field of fields) {
      const raw = (typed[field.name] ?? '').trim();
      if (!raw) {
        if (!field.optional)
          wrong[field.name] = 'plan_simulations.escribe_una_cifra';
        continue;
      }
      const read =
        field.type === 'count'
          ? /^\d{1,3}$/.test(raw)
            ? Number(raw)
            : null
          : parseAmount(raw);
      if (read === null)
        wrong[field.name] = 'plan_simulations.escribe_una_cifra_valida';
      else values[field.name] = read;
    }
    setErrors(wrong);
    show(Object.keys(wrong).length ? null : values);
  }

  return (
    <form className="plan-form" onSubmit={submit} noValidate>
      {choice}
      {fields.map((field) => {
        const input = `${id}-${field.name}`;
        const error = errors[field.name];
        return (
          <div className="app-field" key={field.name}>
            <label htmlFor={input}>
              {field.label}
              {field.type === 'percent' ? ' (%)' : ''}
              {field.type === undefined ? ' (€)' : ''}
              {field.optional && (
                <span className="app-field__detail">
                  {t('plan_simulations.opcional')}
                </span>
              )}
            </label>
            <input
              id={input}
              type="text"
              inputMode={field.type === 'count' ? 'numeric' : 'decimal'}
              autoComplete="off"
              value={localDecimal(typed[field.name] ?? '')}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${input}-error` : undefined}
              onChange={(event) => {
                setTyped({
                  ...typed,
                  [field.name]: localDecimal(event.target.value),
                });
                // An old result must not sit next to new figures.
                if (outcome) show(null);
              }}
            />
            {field.detail && <p className="app-muted">{field.detail}</p>}
            {error && (
              <p className="app-error" id={`${input}-error`} role="alert">
                {t(error)}
              </p>
            )}
          </div>
        );
      })}
      <button type="submit" className="app-secondary">
        {t('plan_simulations.simular')}
      </button>
      <div aria-live="polite">{outcome && <Result outcome={outcome} />}</div>
    </form>
  );
}

function Result({ outcome }: { outcome: Outcome }) {
  const possible = outcome.lines.length > 0;
  return (
    <div className="plan-result">
      <p className="plan-result__tag">
        {possible
          ? t('plan_simulations.resultado_simulado_no_es_tu')
          : t('plan_simulations.no_se_puede_calcular')}
      </p>
      {possible && (
        <dl className="report-evidence">
          {outcome.lines.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {outcome.warnings.map((w) => (
        <p key={w}>{w}</p>
      ))}
      {outcome.assumptions.length > 0 && (
        <ul className="app-muted">
          {outcome.assumptions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Select(props: {
  id: string;
  label: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
}) {
  return (
    <div className="app-field">
      <label htmlFor={props.id}>{props.label}</label>
      <select
        id={props.id}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      >
        {props.options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

interface Common {
  view: PlanView;
  onResult: (outcome: Outcome | null) => void;
}

/** Categories a person can try to lower; needs are compared, not removed. */
const lowerable = (view: PlanView) =>
  view.spending.items.filter(
    (i): i is SpendingItem & { amount: Range } =>
      (i.additive || (i.within !== undefined && i.id.endsWith('_amount'))) &&
      i.reducibility !== 'protected' &&
      i.id !== 'housing' &&
      i.amount !== null &&
      (i.class === 'discretionary' ||
        i.class === 'excessive' ||
        (i.class === 'optimisable' && i.reducibility === 'potential')),
  );

function Recurring({ view, onResult }: Common) {
  const items = lowerable(view);
  const { scenarios } = view.spending;
  return (
    <>
      {scenarios.length > 0 && (
        <div data-scenarios>
          <p className="app-muted">
            {t('plan_simulations.escenarios_hipoteticos_para_comparar_no')}
          </p>
          <dl className="report-evidence">
            {scenarios.map((s) => (
              <div key={s.id}>
                <dt>{s.label}</dt>
                <dd>
                  {euros(s.monthly)}
                  {t('plan_simulations.al_mes')}{' '}
                  {euros({
                    min: s.monthly.min * 12,
                    max: s.monthly.max * 12,
                  })}{' '}
                  {t('plan_simulations.al_ano')}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <Form
        id="sim-recurring"
        fields={items.map((i) => ({
          name: i.id,
          label:
            i.class === 'optimisable'
              ? t('plan_simulations.cuanto_menos_con_una_opcion', i.label)
              : t(
                  'plan_simulations.cuanto_reducirias_en_al_mes',
                  i.label.toLowerCase(),
                ),
          detail: t('plan_simulations.hoy_al_mes', euros(i.amount)),
          optional: true,
        }))}
        onResult={onResult}
        run={(v) => {
          const cuts = Object.fromEntries(
            items.flatMap((i) => {
              const cut = v[i.id];
              return cut === undefined ? [] : [[i.id, cut]];
            }),
          );
          return monthly(view, reduceSpending(items, view.baseline, cuts));
        }}
      />
    </>
  );
}

function Housing({ view, onResult }: Common) {
  const now = view.baseline.costs.housing;
  return (
    <>
      {now && (
        <p className="app-muted">
          {t('plan_simulations.hoy')}
          {euros(now)}
          {t('plan_simulations.al_mes_2')}
        </p>
      )}
      <Form
        id="sim-housing"
        fields={[
          {
            name: 'next',
            label: t('plan_simulations.nuevo_coste_mensual_de_la'),
          },
          {
            name: 'more',
            label: t('plan_simulations.otros_gastos_nuevos_al_mes'),
            optional: true,
          },
          {
            name: 'oneOff',
            label: t('plan_simulations.coste_de_hacer_el_cambio'),
            optional: true,
          },
        ]}
        onResult={onResult}
        run={(v) => {
          const result = changeHousing(view.baseline, {
            next: v.next!,
            ...(v.more !== undefined && { newRecurring: v.more }),
            ...(v.oneOff !== undefined && { oneOff: v.oneOff }),
          });
          const out = monthly(view, result);
          if (result.status === 'ok') {
            out.lines.push(...payback(result.paybackMonths, v.oneOff));
          }
          return out;
        }}
      />
    </>
  );
}

function Vehicle({ view, onResult }: Common) {
  return (
    <Form
      id="sim-vehicle"
      fields={[
        {
          name: 'alternative',
          label: t('plan_simulations.coste_mensual_de_la_alternativa'),
        },
        {
          name: 'sale',
          label: t('plan_simulations.precio_de_venta'),
          optional: true,
        },
        {
          name: 'owed',
          label: t('plan_simulations.deuda_pendiente_del_vehiculo'),
          optional: true,
        },
        {
          name: 'oneOff',
          label: t('plan_simulations.coste_de_hacer_el_cambio'),
          optional: true,
        },
      ]}
      onResult={onResult}
      run={(v) => {
        const result = changeVehicle(view.baseline, {
          alternative: v.alternative!,
          ...(v.sale !== undefined && { salePrice: v.sale }),
          ...(v.owed !== undefined && { outstanding: v.owed }),
          ...(v.oneOff !== undefined && { oneOff: v.oneOff }),
        });
        const out = monthly(view, result);
        if (result.status === 'ok') {
          out.lines.push(...payback(result.paybackMonths, v.oneOff));
          if (result.debtLeft) {
            out.lines.push([
              t('plan_simulations.deuda_que_quedaria'),
              formatEuros(result.debtLeft),
            ]);
          }
        }
        return out;
      }}
    />
  );
}

function Income({ view, onResult }: Common) {
  return (
    <Form
      id="sim-income"
      fields={[
        {
          name: 'extra',
          label: t('plan_simulations.ingresos_netos_adicionales_al_mes'),
        },
      ]}
      onResult={onResult}
      run={(v) => monthly(view, improveIncome(view.baseline, v.extra!))}
    />
  );
}

/** Target, available money, gap and upcoming payment, one line each. */
function reserve(
  view: PlanView,
  result: LiquiditySimulation,
): [string, string][] {
  const { cash, upcoming, referenceMonths } = view.baseline;
  const months = (r: Range) => t('common.meses', span(r));
  const lines: [string, string][] = [
    [t('reserve.target', referenceMonths), euros(result.target!)],
    [t('reserve.available'), euros(cash!)],
    [t('reserve.shortfall'), euros(result.reserveShortfall!)],
  ];
  if (upcoming?.max) {
    lines.push([t('reserve.upcoming'), euros(upcoming)]);
    lines.push([t('reserve.combined'), euros(result.shortfall!)]);
  }
  if (result.reserveShortfall!.max === 0) {
    lines.push([t('reserve.time'), t('reserve.covered')]);
  } else {
    lines.push([t('reserve.time'), months(result.reserveMonths!)]);
  }
  if (upcoming?.max && result.shortfall!.max > 0) {
    lines.push([t('reserve.time_combined'), months(result.months!)]);
  }
  return lines;
}

function Liquidity({ view, onResult }: Common) {
  return (
    <Form
      id="sim-liquidity"
      fields={[
        { name: 'save', label: t('plan_simulations.cuanto_apartarias_al_mes') },
      ]}
      onResult={onResult}
      run={(v) => {
        const result = buildLiquidity(view.baseline, v.save!);
        const out = monthly(view, result);
        if (result.status === 'ok') {
          out.lines.push(...reserve(view, result));
          if (view.baseline.upcoming?.max) {
            out.assumptions.push(t('reserve.overlap'));
          }
        }
        return out;
      }}
    />
  );
}

/** Rate, term and fee are not asked by the questionnaire: they are typed here. */
const terms = (debt: PlanDebt): Field[] => [
  {
    name: 'balance',
    label: t('plan_simulations.capital_pendiente'),
    initial: debt.balance,
  },
  {
    name: 'rate',
    label: t('plan_simulations.tipo_de_interes_nominal_tin'),
    type: 'percent',
  },
  {
    name: 'payment',
    label: t('plan_simulations.cuota_mensual'),
    initial: debt.payment,
  },
];

const toTerms = (debt: PlanDebt, v: Values): DebtTerms => ({
  id: debt.id,
  label: debt.label,
  balance: v.balance!,
  payment: v.payment!,
  mortgage: debt.mortgage,
  arrears: debt.arrears,
  ...(v.rate !== undefined && { nominalRate: v.rate }),
  ...(v.term !== undefined && { remainingMonths: v.term }),
  ...(v.fee !== undefined && { earlyFee: v.fee }),
});

function DebtExtra({ view, onResult }: Common) {
  const [chosen, setChosen] = useState(view.debts[0]!.id);
  const debt = view.debts.find((d) => d.id === chosen)!;
  return (
    <Form
      key={chosen}
      id="sim-debt-extra"
      fields={[
        ...terms(debt),
        {
          name: 'term',
          label: t('plan_simulations.meses_que_quedan'),
          type: 'count',
          optional: true,
        },
        {
          name: 'fee',
          label: t('plan_simulations.comision_por_pagar_antes'),
          optional: true,
        },
        {
          name: 'monthly',
          label: t('plan_simulations.extra_cada_mes'),
          optional: true,
        },
        {
          name: 'lump',
          label: t('plan_simulations.pago_unico_ahora'),
          optional: true,
        },
      ]}
      onResult={onResult}
      choice={
        view.debts.length > 1 && (
          <Select
            id="sim-debt-extra-debt"
            label={t('plan_simulations.que_deuda')}
            value={chosen}
            options={view.debts.map((d) => [d.id, d.label])}
            onChange={(value) => {
              setChosen(value);
              onResult(null);
            }}
          />
        )
      }
      run={(v) => {
        const result = payExtra(view.baseline, toTerms(debt, v), {
          ...(v.monthly !== undefined && { monthly: v.monthly }),
          ...(v.lump !== undefined && { lump: v.lump }),
        });
        const out = monthly(view, result);
        if (result.status === 'ok') {
          out.lines.push(
            [
              t('plan_simulations.meses_hasta_liquidar_hoy'),
              `${result.before!.months}`,
            ],
            [
              t('plan_simulations.meses_hasta_liquidar_simulado'),
              `${result.after!.months}`,
            ],
            [
              t('plan_simulations.ahorro_en_intereses_estimado'),
              formatEuros(result.saved!),
            ],
          );
          if (result.cushionAfter) {
            out.lines.push([
              t('plan_simulations.colchon_que_quedaria'),
              monthsText(result.cushionAfter),
            ]);
          }
        }
        return out;
      }}
    />
  );
}

const ordinary = (view: PlanView) => view.debts.filter((d) => !d.mortgage);

function DebtMethods({ view, onResult }: Common) {
  const debts = ordinary(view);
  return (
    <Form
      id="sim-debt-methods"
      fields={[
        ...debts.flatMap((d) =>
          terms(d).map((f) => ({
            ...f,
            name: `${f.name}:${d.id}`,
            label: `${d.label}: ${f.label.toLowerCase()}`,
            optional: f.name === 'rate',
          })),
        ),
        { name: 'extra', label: t('plan_simulations.extra_cada_mes') },
      ]}
      onResult={onResult}
      run={(v) => {
        const list = debts.map((d) =>
          toTerms(d, {
            balance: v[`balance:${d.id}`],
            rate: v[`rate:${d.id}`],
            payment: v[`payment:${d.id}`],
          }),
        );
        const result = compareMethods(view.baseline, list, v.extra!);
        const names = (order: string[]) =>
          order
            .map((id) => debts.find((d) => d.id === id)!.label)
            .join(t('plan_simulations.despues'));
        const lines: [string, string][] = [];
        for (const [name, method] of [
          [t('plan_simulations.avalancha'), result.avalanche],
          [t('plan_simulations.bola_de_nieve'), result.snowball],
        ] as const) {
          if (!method) continue;
          lines.push([t('common.orden', name), names(method.order)]);
          if (method.months !== null && method.interest !== null) {
            lines.push([
              t('plan_simulations.plazo_e_intereses', name),
              t(
                'common.meses_e_intereses',
                method.months,
                formatEuros(method.interest),
              ),
            ]);
          }
        }
        return {
          lines,
          warnings: result.warnings,
          assumptions: result.assumptions,
        };
      }}
    />
  );
}

function DebtOffer({ view, onResult }: Common) {
  const debts = ordinary(view);
  return (
    <Form
      id="sim-debt-offer"
      fields={[
        ...debts.flatMap((d): Field[] => [
          {
            name: `payment:${d.id}`,
            label: t('plan_simulations.cuota_actual', d.label),
            initial: d.payment,
          },
          {
            name: `term:${d.id}`,
            label: t('plan_simulations.meses_que_quedan_2', d.label),
            type: 'count',
          },
        ]),
        { name: 'payment', label: t('plan_simulations.oferta_cuota_mensual') },
        {
          name: 'months',
          label: t('plan_simulations.oferta_meses'),
          type: 'count',
        },
        {
          name: 'fees',
          label: t('plan_simulations.oferta_gastos_de_apertura'),
        },
        {
          name: 'cancel',
          label: t('plan_simulations.coste_de_cancelar_lo_actual'),
        },
      ]}
      onResult={onResult}
      run={(v) => {
        const result = compareOffer(
          view.baseline,
          debts.map((d) => ({
            id: d.id,
            label: d.label,
            balance: d.balance ?? 0,
            payment: v[`payment:${d.id}`]!,
            remainingMonths: v[`term:${d.id}`]!,
          })),
          {
            payment: v.payment!,
            months: v.months!,
            fees: v.fees!,
            cancellation: v.cancel!,
          },
        );
        const out = monthly(view, result);
        if (result.status === 'ok') {
          out.lines.push(
            [
              t('plan_simulations.diferencia_en_el_total_a'),
              formatEuros(result.totalDifference!),
            ],
            [
              t('plan_simulations.plazo'),
              t(
                'plan_simulations.meses_hoy_con_la_oferta',
                result.months!.now,
                result.months!.offer,
              ),
            ],
          );
        }
        return out;
      }}
    />
  );
}

const forms: Record<
  SimulationId,
  { title: string; form: (p: Common) => React.ReactNode }
> = localised({
  recurring: {
    title: msg('plan_simulations.reducir_un_gasto'),
    form: Recurring,
  },
  housing: {
    title: msg('plan_simulations.cambiar_el_coste_de_la'),
    form: Housing,
  },
  vehicle: {
    title: msg('plan_simulations.cambiar_el_coste_del_vehiculo'),
    form: Vehicle,
  },
  income: {
    title: msg('plan_simulations.aumentar_los_ingresos'),
    form: Income,
  },
  liquidity: {
    title: msg('plan_simulations.crear_un_colchon_de_seguridad'),
    form: Liquidity,
  },
  debt_extra: {
    title: msg('plan_simulations.pagar_mas_de_la_cuota'),
    form: DebtExtra,
  },
  debt_methods: {
    title: msg('plan_simulations.avalancha_frente_a_bola_de'),
    form: DebtMethods,
  },
  debt_offer: {
    title: msg('plan_simulations.comparar_una_oferta_que_ya'),
    form: DebtOffer,
  },
});

const available: Partial<Record<SimulationId, (v: PlanView) => boolean>> = {
  recurring: (v) => lowerable(v).length > 0,
  debt_extra: (v) => v.debts.length > 0,
  debt_methods: (v) => ordinary(v).length > 1,
  debt_offer: (v) => ordinary(v).length > 0,
};

export function Simulations({ view }: { view: PlanView }) {
  const [results, setResults] = useState<
    Partial<Record<SimulationId, Simulation>>
  >({});
  const ids = view.simulations.filter((id) => available[id]?.(view) ?? true);
  if (!ids.length) return null;
  const chosen = ids.flatMap((id) => results[id] ?? []);
  const total =
    chosen.length > 1 ? monthly(view, combine(view.baseline, chosen)) : null;
  return (
    <section aria-labelledby="plan-simulations">
      <h2 id="plan-simulations">{t('plan_simulations.simulaciones')}</h2>
      <p className="app-muted">
        {t('plan_simulations.prueba_cambios_con_tus_cifras')}
      </p>
      {ids.map((id) => {
        const { title, form: Body } = forms[id];
        return (
          <details key={id} data-simulation={id}>
            <summary>{title}</summary>
            <Body
              view={view}
              onResult={(outcome) =>
                setResults((now) => ({ ...now, [id]: outcome?.simulation }))
              }
            />
          </details>
        );
      })}
      {total && (
        <div className="plan-total">
          <h3>{t('plan_simulations.tus_simulaciones_juntas')}</h3>
          <Result outcome={total} />
        </div>
      )}
    </section>
  );
}
