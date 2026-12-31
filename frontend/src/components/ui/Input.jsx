import './ui.css';

export default function Input({ variant = 'standard', className = '', ...props }) {
  return (
    <input
      className={`ui-control ui-input-${variant} ${className}`.trim()}
      {...props}
    />
  );
}
