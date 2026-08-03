export function ErrorAlert({ message }) {
  if (!message) return null;
  return <div className="owner-alert owner-alert--error">{message}</div>;
}
