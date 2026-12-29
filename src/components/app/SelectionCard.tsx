interface Props {
  name: string;
  value: string;
  title: string;
  description?: string | undefined;
  type?: 'radio' | 'checkbox';
  detail?: string;
  /** A way out, such as «No lo sé», rather than an answer. */
  quiet?: boolean;
  checked: boolean;
  onSelect: (value: string) => void;
}

export function SelectionCard(props: Props) {
  const { name, value, title, description, detail, checked, onSelect } = props;
  const { type = 'radio', quiet = false } = props;
  return (
    <label className={quiet ? 'app-choice app-choice--quiet' : 'app-choice'}>
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
      />
      <span>
        <strong>{title}</strong>
        {description && <span>{description}</span>}
        {detail && <span className="app-choice__detail">{detail}</span>}
      </span>
    </label>
  );
}
