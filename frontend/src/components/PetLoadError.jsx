import Button from './ui/Button.jsx';
import FormError from './ui/FormError.jsx';
import { getApiError } from '../services/api';
import { useTranslation } from 'react-i18next';

export default function PetLoadError({ error, isRetrying, onRetry }) {
  const { t } = useTranslation();
  return (
    <>
      <FormError>{t(getApiError(error).message)}</FormError>
      <Button busy={isRetrying} onClick={() => onRetry()}>
        {t('common.tryAgain')}
      </Button>
    </>
  );
}
