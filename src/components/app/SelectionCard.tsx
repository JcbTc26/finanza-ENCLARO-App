interface Props {
  name: string;
  value: string;
  title: string;
  description?: string | undefined;
  type?: 'radio' | 'checkbox';
  detail?: string;
  checked: boolean;
  onSelect: (value: string) => void;
}

export function SelectionCard(props: Props) {
  const { name, value, title, description, detail, checked, onSelect } = props;
  const { type = 'radio' } = props;
  return (
    <label className="app-choice">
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
