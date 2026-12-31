import './ui.css';

export default function Badge({ variant = 'count', className = '', ...props }) {
  return (
    <span
      className={`ui-badge ui-badge-${variant} ${className}`.trim()}
      {...props}
    />
  );
}
