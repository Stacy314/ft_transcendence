import { getApiError } from '../services/api';
import { useTranslation } from 'react-i18next';

export default function PetLoadError({ error, isRetrying, onRetry }) {
  const { t } = useTranslation();
  return (
    <>
      <p role="alert">{t(getApiError(error).message)}</p>
      <button type="button" disabled={isRetrying} onClick={() => onRetry()}>
        {t('common.tryAgain')}
      </button>
    </>
  );
}
