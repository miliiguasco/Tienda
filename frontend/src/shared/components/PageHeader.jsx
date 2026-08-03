export function PageHeader({ title, children }) {
  return (
    <div className="owner-page-header">
      <h1>{title}</h1>
      {children ? <div className="owner-actions">{children}</div> : null}
    </div>
  );
}
