import { STATUS_LABELS, STATUS_TONES } from '../lib/enums.js';

export function StatusBadge({ status, label }) {
  const text = label || STATUS_LABELS[status] || status || '—';
  const tone = STATUS_TONES[status] || 'neutral';
  return <span className={`badge badge-${tone}`}>{text}</span>;
}
