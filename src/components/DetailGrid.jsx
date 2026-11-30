export function DetailGrid({ items }) {
  return (
    <dl className="detail-grid" style={{ margin: 0 }}>
      {items.map(({ label, value, tabular = false }) => (
        <div className="detail-item" key={label}>
          <dt>{label}</dt>
          <dd className={tabular ? 'tabular' : ''}>{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
