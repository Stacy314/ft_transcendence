import './ui.css';

export default function ProgressBar({ value, label, tone = 'primary', className = '' }) {
  const percentage = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;

  return (
    <div className={`ui-progress ui-progress-${tone} ${className}`.trim()}>
      <div className="ui-progress-label">
        <span>{label}</span>
        <strong>{percentage}%</strong>
      </div>
      <progress aria-label={label} max={100} value={percentage} />
    </div>
  );
}
