import { Outlet, Link } from 'react-router-dom';
import { useCurrentUser } from '../../hooks/useMe';
import { useLogout } from '../../hooks/useAuthActions';
import './style.css';

export default function HeaderFooter() {
  const { isLoggedIn } = useCurrentUser();
  const logoutMutation = useLogout();

  return (
    <div className="site-layout">
      <header className="site-header">
        <Link to="/">Logo</Link>
        <nav aria-label="Main navigation">
          <Link to="/friends">Friends</Link>
        </nav>
        {isLoggedIn && (
          <button
            type="button"
            className="logout-button"
            aria-label={logoutMutation.isPending ? 'Logging out' : 'Log out'}
            title={logoutMutation.isPending ? 'Logging out' : 'Log out'}
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
          >
            <svg
              aria-hidden="true"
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
          </button>
        )}
      </header>
      {logoutMutation.isError && (
        <p className="logout-error" role="alert">
          Could not log out. Please try again.
        </p>
      )}

      <div className="site-content">
        <Outlet />
      </div>

      <footer className="site-footer">
        <span>© Transcengotchi</span>
        <nav aria-label="Legal">
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Service</Link>
        </nav>
      </footer>
    </div>
  );
}
