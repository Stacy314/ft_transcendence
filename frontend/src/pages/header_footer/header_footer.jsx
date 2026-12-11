import { Outlet, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import './style.css';

export default function HeaderFooter() {
  const { t } = useTranslation();
  return (
    <div className="site-layout">
      <header className="site-header">
        <Link to="/">Logo</Link>
      </header>

      <div className="site-content">
        <Outlet />
      </div>

      <footer className="site-footer">
        <span>© Transcengotchi</span>
        <nav aria-label="Legal">
          <Link to="/privacy">{t('privacy.title')}</Link>
          <Link to="/terms">{t('terms.title')}</Link>
        </nav>
      </footer>
    </div>
  );
}
