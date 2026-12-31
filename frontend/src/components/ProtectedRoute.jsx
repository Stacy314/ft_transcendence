import Button from './ui/Button.jsx';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useMe } from '../hooks/useMe';
import { useTranslation } from 'react-i18next';

export default function ProtectedRoute() {
  const { t } = useTranslation();
  const { data: user, isPending, isError, isFetching, refetch } = useMe();
  const location = useLocation();

  if (isPending) return <p role="status">{t('auth.checkingSession')}</p>;

  // A failed session check can be retried here. Redirect only if the check succeeds without finding a user.
  if (isError) {
    return (
      <div role="alert">
        <p>{t('auth.sessionVerificationFailed')}</p>
        <Button busy={isFetching} onClick={() => refetch()}>
          {isFetching ? t('auth.checking') : t('common.tryAgain')}
        </Button>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return <Outlet />;
}
