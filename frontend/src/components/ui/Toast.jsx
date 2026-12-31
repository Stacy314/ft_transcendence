import IconButton from './IconButton.jsx';
import { useTranslation } from 'react-i18next';

export default function Toast({ children, onDismiss, stacked = false, type = 'info' }) {
  const { t } = useTranslation();
  // Keep the live region mounted so screen readers pick up new messages.
  const hasMessage = Boolean(children);
  const tone = {
    info: 'bg-surface-tinted',
    success: 'bg-success-surface',
    error: 'bg-error-surface',
  }[type] ?? 'bg-surface-tinted';

  return (
    <div className={stacked ? 'w-full max-w-sm' : 'fixed bottom-4 right-4 z-50 max-w-[min(24rem,calc(100vw-2rem))]'}>
      <div
        className={
          hasMessage
            ? `flex items-start gap-4 rounded-lg ${tone} p-4 text-foreground shadow-overlay`
            : ""
        }
      >
        <div className="min-w-0 flex-1 wrap-anywhere" role="status">
          {children}
        </div>

        {hasMessage && (
          <IconButton
            icon="close"
            variant="plain"
            label={t('common.dismissNotification')}
            onClick={onDismiss}
          />
        )}
      </div>
    </div>
  );
}