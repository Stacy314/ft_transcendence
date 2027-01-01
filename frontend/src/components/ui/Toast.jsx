import { useTranslation } from 'react-i18next';

export default function Toast({ children, onDismiss, stacked = false, type = 'info' }) {
  const { t } = useTranslation();
  // Keep the live region mounted so screen readers pick up new messages.
  const hasMessage = Boolean(children);
  const tone = {
    info: 'bg-surface-tinted',
    success: 'bg-green-100',
    error: 'bg-error-surface',
  }[type] ?? 'bg-surface-tinted';

  return (
    <div className={stacked ? 'w-full max-w-sm' : 'fixed bottom-4 right-4 z-50 max-w-sm'}>
      <div
        className={
          hasMessage
            ? `flex items-start gap-4 rounded-lg ${tone} p-4 text-foreground shadow-lg`
            : ""
        }
      >
        <div className="min-w-0 flex-1" role="status">
          {children}
        </div>

        {hasMessage && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t('common.dismissNotification')}
            className="shrink-0 rounded px-2 focus-visible:outline-2 focus-visible:outline-focus"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}