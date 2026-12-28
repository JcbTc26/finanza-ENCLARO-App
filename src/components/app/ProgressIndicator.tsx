export function ProgressIndicator({
  current,
  total,
}: {
  current: number;
  total: number;
}) {
  const label = `Paso ${current} de ${total}`;
  return (
    <div className="app-progress">
      <span aria-hidden="true">{label}</span>
      <progress value={current} max={total} aria-label={label} />
    </div>
  );
}
