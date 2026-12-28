interface Props {
  name: string;
  value: string;
  title: string;
  description: string;
  checked: boolean;
  onSelect: (value: string) => void;
}

export function SelectionCard(props: Props) {
  const { name, value, title, description, checked, onSelect } = props;
  return (
    <label className="app-choice">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
      />
      <span>
        <strong>{title}</strong>
        <span>{description}</span>
      </span>
    </label>
  );
}
