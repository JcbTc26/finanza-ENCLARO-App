import { sources } from '../../lib/detection/sources';
import {
  categories,
  type Confidence,
  type Finding,
  type Status,
} from '../../lib/detection/types';
import { formatEuros, type Range } from '../../lib/questionnaire/money';

const statuses: Record<Status, string> = {
  problem: 'Problema detectado',
  warning: 'Posible señal de alerta',
  insufficient: 'Falta información',
  context: 'Para tener en cuenta',
};
const confidences: Record<Confidence, string> = {
  high: 'alta',
  medium: 'media',
  low: 'baja',
};

const euros = ({ min, max }: Range) =>
  min === max
    ? formatEuros(min)
    : `entre ${formatEuros(min)} y ${formatEuros(max)}`;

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
  if (!shared) return <List label="Lo que has contado" items={items} />;
  return (
    <details>
      <summary>Ver algo que es solo sobre ti</summary>
      <p className="app-muted">
        En un dispositivo compartido, otra persona podría verlo.
      </p>
      <List label="Lo que has contado" items={items} />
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
          ` · ${finding.perspective === 'individual' ? 'Sobre ti' : 'El hogar'}`}
      </p>
      <h3>{finding.title}</h3>
      <p>{finding.what}</p>
      <details>
        <summary>
          En qué se basa<span className="app-sr-only">: {finding.title}</span>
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
              ? 'Ahorro posible estimado, solo si se cambia'
              : 'Coste estimado'}
            : {euros(impact.monthly)} al mes, {euros(impact.annual)} al año.
          </p>
        )}
        <List label="A tener en cuenta" items={finding.context} />
        <Personal items={finding.personal ?? []} shared={shared} />
        <List label="Falta saber" items={finding.missing} />
        <List label="Qué cambiaría la conclusión" items={finding.changes} />
        {finding.status !== 'insufficient' && (
          <p className="app-muted">
            Confianza en los datos: {confidences[finding.confidence]}.
            {finding.followUps.length > 0 &&
              ' Todavía hay preguntas sobre esto sin responder.'}
          </p>
        )}
        <List
          label="Fuente"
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
      <p className="app-muted">
        Sale de lo que has indicado. No es una valoración ni un consejo.
      </p>
      {seen.length === 0 ? (
        <p>
          No vemos señales en lo que hemos podido revisar. No significa que todo
          vaya bien.
        </p>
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
            Lo que no hemos podido comprobar ({unchecked.length})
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
