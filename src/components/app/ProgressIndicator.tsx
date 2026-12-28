export function ProgressIndicator({
  current,
  total,
  label = `Paso ${current} de ${total}`,
}: {
  current: number;
  total: number;
  label?: string;
}) {
  return (
    <div className="app-progress">
      <span aria-hidden="true">{label}</span>
      <progress value={current} max={total} aria-label={label} />
    </div>
  );
}
