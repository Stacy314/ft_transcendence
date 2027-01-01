import { Link, Outlet, useLocation } from 'react-router-dom';
import logo from '../../assets/transcendochi-logo.svg';
import Button from '../../components/ui/Button.jsx';
import { useLogout } from '../../hooks/useAuthActions';
import { useFriendRequestNotifications } from '../../hooks/useFriendRequestNotifications';
import { useCurrentUser } from '../../hooks/useMe';
import { useMessageNotifications } from '../../hooks/useMessageNotifications';
import { getApiError } from '../../services/api';
import { useTranslation } from 'react-i18next';
import LanguageSelector from '../../components/LanguageSelector.jsx';

// Nested routes render here inside the shared header and footer.
export default function HeaderFooter() {
  const { t } = useTranslation();
  const { user, isLoggedIn } = useCurrentUser();
  const location = useLocation();
  useFriendRequestNotifications(user?.id);
  useMessageNotifications(user?.id, location.pathname !== '/dashboard');
  const logout = useLogout();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex w-full flex-wrap items-center justify-between gap-4 bg-(--panel-background) px-8 py-4">
        <Link to="/" className="max-w-full" aria-label={t('headerFooter.home')}>
          <img
            className="block h-auto w-75 max-w-full"
            src={logo}
            alt="Transcengochi"
            width="390"
            height="76"
          />
        </Link>

        {isLoggedIn && (
          <nav
            className="flex flex-wrap items-center gap-3"
            aria-label={t('headerFooter.account')}
          >
            <Link className="ui-button-secondary no-underline" to="/friends">
              {t('friends.title')}
            </Link>
            <Link className="ui-button-secondary no-underline" to="/profile">
              {t('navigation.profile')}
            </Link>
            <Button
              variant="secondary"
              busy={logout.isPending}
              onClick={() => logout.mutate()}
              aria-label={logout.isPending ? t('navigation.loggingOut') : t('navigation.signOut')}
              title={logout.isPending ? t('navigation.loggingOut') : t('navigation.signOut')}
              className="flex items-center gap-2"
            >
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 17l5-5-5-5M15 12H3" />
                <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
              </svg>
              {logout.isPending ? t('navigation.loggingOut') : t('navigation.signOut')}
            </Button>
          </nav>
        )}
      </header>
      {logout.isError && (
        <p className="m-0 px-8 py-3 text-[#842e22]" role="alert">
          {t(getApiError(logout.error).message)}
        </p>
      )}

      <div className="grid w-full flex-1 place-items-center">
        <Outlet />
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 bg-(--panel-background) px-4 py-4 sm:px-8">
        <div className="flex flex-wrap items-center gap-4">
          <span>© Transcengotchi</span>
          <LanguageSelector />
        </div>
        <nav className="flex flex-wrap gap-4" aria-label={t('headerFooter.legal')}>
          <Link to="/privacy" className="underline">
            {t('privacy.title')}
          </Link>
          <Link to="/terms" className="underline">
            {t('terms.title')}
          </Link>

        </nav>
      </footer>
    </div>
  );
}
