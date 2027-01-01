import { localised, msg, t } from '../../lib/i18n';
import { impactLabel } from '../../lib/detection/base';
import { sources } from '../../lib/detection/sources';
import {
  categories,
  type Confidence,
  type Finding,
  type Status,
} from '../../lib/detection/types';
import { formatEuros, type Range } from '../../lib/questionnaire/money';

const statuses: Record<Status, string> = localised({
  problem: msg('findings.problema_detectado'),
  warning: msg('findings.posible_senal_de_alerta'),
  insufficient: msg('findings.falta_informacion'),
  context: msg('findings.para_tener_en_cuenta'),
});
const confidences: Record<Confidence, string> = {
  high: 'alta',
  medium: 'media',
  low: 'baja',
};

const euros = ({ min, max }: Range) =>
  min === max
    ? formatEuros(min)
    : t('findings.entre_y', formatEuros(min), formatEuros(max));

interface Props {
  findings: Finding[];
  title: string;
  /** Say whose each finding is, when there are two perspectives. */
  showWhose: boolean;
  /** Other people in the home may be looking at the same screen. */
  shared: boolean;
}

function List({ label, items }: { label: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <>
      <h4>{label}</h4>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  );
}

/** Own habits. With more people at home, shown only when asked for. */
function Personal({ items, shared }: { items: string[]; shared: boolean }) {
  if (items.length === 0) return null;
  if (!shared)
    return <List label={t('findings.lo_que_has_contado')} items={items} />;
  return (
    <details>
      <summary>{t('findings.ver_algo_que_es_solo')}</summary>
      <p className="app-muted">
        {t('findings.en_un_dispositivo_compartido_otra')}
      </p>
      <List label={t('findings.lo_que_has_contado')} items={items} />
    </details>
  );
}

function Card(props: { finding: Finding; whose: boolean; shared: boolean }) {
  const { finding, whose, shared } = props;
  const { impact } = finding;
  return (
    <li className="app-finding" data-status={finding.status}>
      <p className="app-finding__status">
        {statuses[finding.status]} · {categories[finding.category]}
        {whose &&
          ` · ${finding.perspective === 'individual' ? t('findings.sobre_ti') : t('findings.el_hogar')}`}
      </p>
      <h3>{finding.title}</h3>
      <p>{finding.what}</p>
      <details>
        <summary>
          {t('findings.en_que_se_basa')}
          <span className="app-sr-only">: {finding.title}</span>
        </summary>
        <p>{finding.why}</p>
        {finding.evidence.length > 0 && (
          <dl>
            {finding.evidence.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {impact && (
          <p>
            {impact.kind === 'possible_saving'
              ? t('findings.ahorro_posible_estimado_solo_si')
              : impactLabel(finding)}
            : {euros(impact.monthly)}
            {t('findings.al_mes')}
            {euros(impact.annual)}
            {t('findings.al_ano')}
          </p>
        )}
        <List label={t('findings.a_tener_en_cuenta')} items={finding.context} />
        <Personal items={finding.personal ?? []} shared={shared} />
        <List label={t('findings.falta_saber')} items={finding.missing} />
        <List
          label={t('findings.que_cambiaria_la_conclusion')}
          items={finding.changes}
        />
        {finding.status !== 'insufficient' && (
          <p className="app-muted">
            {t('findings.confianza_en_los_datos')}
            {confidences[finding.confidence]}.
            {finding.followUps.length > 0 &&
              t('findings.todavia_hay_preguntas_sobre_esto')}
          </p>
        )}
        <List
          label={t('findings.fuente')}
          items={finding.sources.map((id) => sources[id].name)}
        />
      </details>
    </li>
  );
}

export function Findings({ findings, title, showWhose, shared }: Props) {
  const seen = findings.filter((f) => f.status !== 'insufficient');
  const unchecked = findings.filter((f) => f.status === 'insufficient');
  return (
    <section>
      <h2>{title}</h2>
      <p className="app-muted">{t('findings.sale_de_lo_que_has')}</p>
      {seen.length === 0 ? (
        <p>{t('findings.no_vemos_senales_en_lo')}</p>
      ) : (
        <ul className="app-list">
          {seen.map((finding) => (
            <Card
              key={finding.id}
              finding={finding}
              whose={showWhose}
              shared={shared}
            />
          ))}
        </ul>
      )}
      {unchecked.length > 0 && (
        <details>
          <summary>
            {t('findings.lo_que_no_hemos_podido')}
            {unchecked.length})
          </summary>
          <ul className="app-list">
            {unchecked.map((finding) => (
              <Card
                key={finding.id}
                finding={finding}
                whose={showWhose}
                shared={shared}
              />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
