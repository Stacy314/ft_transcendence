import './ui.css';

export default function FormError({ variant = 'form', className = '', ...props }) {
  return (
    <p
      className={`ui-${variant}-error ${className}`.trim()}
      role="alert"
      {...props}
    />
  );
}
