import Button from './Button.jsx';
import Icon from './Icon.jsx';

export default function IconButton({
  icon,
  label,
  size = 16,
  variant = 'icon',
  className = '',
  children,
  ...props
}) {
  return (
    <Button
      variant={variant}
      className={`ui-icon-button ${className}`.trim()}
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon name={icon} size={size} />
      {children}
    </Button>
  );
}
