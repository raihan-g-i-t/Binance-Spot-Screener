export function ConfirmedBadge({ confirmed }: { confirmed: boolean }) {
  if (!confirmed) return <span className="not-confirmed">—</span>;
  return (
    <span className="confirmed-badge">
      <span aria-hidden="true">✓</span> Confirmed
    </span>
  );
}
