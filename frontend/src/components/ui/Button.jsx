import { Link } from 'react-router-dom';
import './ui.css';

export default function Button({
  variant = 'primary',
  size,
  type = 'button',
  className = '',
  busy = false,
  disabled = false,
  ...props
}) {
  // Disable the button while a request is running to prevent repeat submissions.
  return (
    <button
      type={type}
      className={`ui-button ui-button-${variant} ${className}`.trim()}
      data-size={size}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    />
  );
}

// Navigation keeps a real URL and the browser's link behavior.
export function ButtonLink({ className = '', ...props }) {
  return <Link className={`ui-button ui-button-secondary ${className}`.trim()} {...props} />;
}
