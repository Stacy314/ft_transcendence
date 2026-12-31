import './ui.css';

export default function Select({ variant = 'standard', className = '', ...props }) {
  return (
    <select
      className={`ui-control ui-select-${variant} ${className}`.trim()}
      {...props}
    />
  );
}
