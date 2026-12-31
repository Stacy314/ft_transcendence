import './ui.css';

export default function Avatar({ src, alt = '', fallback, size = 'lg', className = '', ...props }) {
  const classes = `ui-avatar ui-avatar-${size} ${className}`.trim();

  if (!src) {
    return (
      <span
        className={classes}
        aria-hidden={!alt || undefined}
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        {...props}
      >
        {fallback}
      </span>
    );
  }
  return <img className={classes} src={src} alt={alt} {...props} />;
}
