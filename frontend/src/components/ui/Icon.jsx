// Keep the sprite as a separate file so each icon can reference its symbol by name.
import icons from './icons.svg?no-inline';

// The surrounding text or button provides the accessible name.
export default function Icon({ name, size = 16, className }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} className={className}>
      <use href={icons + '#' + name} width={size} height={size} />
    </svg>
  );
}
