import { useState, type FormEvent } from 'react';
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
  min === max ? formatEuros(min) : `${formatEuros(min)} a ${formatEuros(max)}`;

const span = (r: Range) =>
  r.min === r.max ? `${r.min}` : `entre ${r.min} y ${r.max}`;

const text = (value: number) => (value / 100).toFixed(2).replace('.', ',');

/** What changes in the month, next to what is true today. */
function monthly(view: PlanView, result: Simulation): Outcome {
  if (result.status !== 'ok') {
    return { lines: [], warnings: result.warnings, assumptions: [] };
  }
  const { margin } = view.baseline;
  const change = result.change!;
  const lines: [string, string][] = [];
  if (margin) lines.push(['Hoy, margen mensual real', signed(margin)]);
  if (result.margin) {
    lines.push(['En la simulación, margen mensual', signed(result.margin)]);
  }
  lines.push(
    ['Diferencia al mes', signed(change)],
    [
      'Diferencia al año',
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
          'Recuperar el coste del cambio',
          r ? `${span(r)} meses` : 'No se recupera con estas cifras',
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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const show = (next: Outcome | null) => {
    setOutcome(next);
    onResult(next);
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values: Values = {};
    const wrong: Record<string, string> = {};
    for (const field of fields) {
      const raw = (typed[field.name] ?? '').trim();
      if (!raw) {
        if (!field.optional) wrong[field.name] = 'Escribe una cifra.';
        continue;
      }
      const read =
        field.type === 'count'
          ? /^\d{1,3}$/.test(raw)
            ? Number(raw)
            : null
          : parseAmount(raw);
      if (read === null) wrong[field.name] = 'Escribe una cifra válida.';
      else values[field.name] = read;
    }
    setErrors(wrong);
    show(Object.keys(wrong).length ? null : run(values));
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
                <span className="app-field__detail"> Opcional</span>
              )}
            </label>
            <input
              id={input}
              type="text"
              inputMode={field.type === 'count' ? 'numeric' : 'decimal'}
              autoComplete="off"
              value={typed[field.name] ?? ''}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${input}-error` : undefined}
              onChange={(event) => {
                setTyped({ ...typed, [field.name]: event.target.value });
                // An old result must not sit next to new figures.
                if (outcome) show(null);
              }}
            />
            {field.detail && <p className="app-muted">{field.detail}</p>}
            {error && (
              <p className="app-error" id={`${input}-error`} role="alert">
                {error}
              </p>
            )}
          </div>
        );
      })}
      <button type="submit" className="app-secondary">
        Simular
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
          ? 'Resultado simulado: no es tu situación actual'
          : 'No se puede calcular'}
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
            Escenarios hipotéticos para comparar. No son ahorro conseguido y no
            se suman entre sí.
          </p>
          <dl className="report-evidence">
            {scenarios.map((s) => (
              <div key={s.id}>
                <dt>{s.label}</dt>
                <dd>
                  {euros(s.monthly)} al mes ·{' '}
                  {euros({
                    min: s.monthly.min * 12,
                    max: s.monthly.max * 12,
                  })}{' '}
                  al año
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
              ? `${i.label}: cuánto menos con una opción más barata`
              : `Cuánto reducirías en ${i.label.toLowerCase()} al mes`,
          detail: `Hoy: ${euros(i.amount)} al mes.`,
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
      {now && <p className="app-muted">Hoy: {euros(now)} al mes.</p>}
      <Form
        id="sim-housing"
        fields={[
          { name: 'next', label: 'Nuevo coste mensual de la vivienda' },
          {
            name: 'more',
            label: 'Otros gastos nuevos al mes',
            optional: true,
          },
          { name: 'oneOff', label: 'Coste de hacer el cambio', optional: true },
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
        { name: 'alternative', label: 'Coste mensual de la alternativa' },
        { name: 'sale', label: 'Precio de venta', optional: true },
        { name: 'owed', label: 'Deuda pendiente del vehículo', optional: true },
        { name: 'oneOff', label: 'Coste de hacer el cambio', optional: true },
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
              'Deuda que quedaría',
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
      fields={[{ name: 'extra', label: 'Ingresos netos adicionales al mes' }]}
      onResult={onResult}
      run={(v) => monthly(view, improveIncome(view.baseline, v.extra!))}
    />
  );
}

function Liquidity({ view, onResult }: Common) {
  return (
    <Form
      id="sim-liquidity"
      fields={[{ name: 'save', label: 'Cuánto apartarías al mes' }]}
      onResult={onResult}
      run={(v) => {
        const result = buildLiquidity(view.baseline, v.save!);
        const out = monthly(view, result);
        if (result.status === 'ok') {
          out.lines.push(
            [
              `Falta para cubrir ${view.baseline.referenceMonths} meses`,
              euros(result.shortfall!),
            ],
            ['Tiempo necesario', `${span(result.months!)} meses`],
          );
        }
        return out;
      }}
    />
  );
}

/** Rate, term and fee are not asked by the questionnaire: they are typed here. */
const terms = (debt: PlanDebt): Field[] => [
  { name: 'balance', label: 'Capital pendiente', initial: debt.balance },
  {
    name: 'rate',
    label: 'Tipo de interés nominal (TIN), no la TAE',
    type: 'percent',
  },
  { name: 'payment', label: 'Cuota mensual', initial: debt.payment },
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
          label: 'Meses que quedan',
          type: 'count',
          optional: true,
        },
        { name: 'fee', label: 'Comisión por pagar antes', optional: true },
        { name: 'monthly', label: 'Extra cada mes', optional: true },
        { name: 'lump', label: 'Pago único ahora', optional: true },
      ]}
      onResult={onResult}
      choice={
        view.debts.length > 1 && (
          <Select
            id="sim-debt-extra-debt"
            label="Qué deuda"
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
            ['Meses hasta liquidar, hoy', `${result.before!.months}`],
            ['Meses hasta liquidar, simulado', `${result.after!.months}`],
            ['Ahorro en intereses, estimado', formatEuros(result.saved!)],
          );
          if (result.cushionAfter) {
            out.lines.push([
              'Colchón que quedaría',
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
        { name: 'extra', label: 'Extra cada mes' },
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
            .join(', después ');
        const lines: [string, string][] = [];
        for (const [name, method] of [
          ['Avalancha', result.avalanche],
          ['Bola de nieve', result.snowball],
        ] as const) {
          if (!method) continue;
          lines.push([`${name}: orden`, names(method.order)]);
          if (method.months !== null && method.interest !== null) {
            lines.push([
              `${name}: plazo e intereses`,
              `${method.months} meses, ${formatEuros(method.interest)}`,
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
            label: `${d.label}: cuota actual`,
            initial: d.payment,
          },
          {
            name: `term:${d.id}`,
            label: `${d.label}: meses que quedan`,
            type: 'count',
          },
        ]),
        { name: 'payment', label: 'Oferta: cuota mensual' },
        { name: 'months', label: 'Oferta: meses', type: 'count' },
        { name: 'fees', label: 'Oferta: gastos de apertura' },
        { name: 'cancel', label: 'Coste de cancelar lo actual' },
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
              'Diferencia en el total a pagar',
              formatEuros(result.totalDifference!),
            ],
            [
              'Plazo',
              `${result.months!.now} meses hoy, ${result.months!.offer} con la oferta`,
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
> = {
  recurring: { title: 'Reducir un gasto', form: Recurring },
  housing: { title: 'Cambiar el coste de la vivienda', form: Housing },
  vehicle: { title: 'Cambiar el coste del vehículo', form: Vehicle },
  income: { title: 'Aumentar los ingresos', form: Income },
  liquidity: { title: 'Crear un colchón de seguridad', form: Liquidity },
  debt_extra: { title: 'Pagar más de la cuota', form: DebtExtra },
  debt_methods: {
    title: 'Avalancha frente a bola de nieve',
    form: DebtMethods,
  },
  debt_offer: { title: 'Comparar una oferta que ya tengas', form: DebtOffer },
};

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
      <h2 id="plan-simulations">Simulaciones</h2>
      <p className="app-muted">
        Prueba cambios con tus cifras. Son hipótesis: no modifican tus
        respuestas ni se guardan.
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
          <h3>Tus simulaciones juntas</h3>
          <Result outcome={total} />
        </div>
      )}
    </section>
  );
}
