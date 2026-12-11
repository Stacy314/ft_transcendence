import '../login/style.css';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <main className="login-page">
      <form className="login-form forgot-form" onSubmit={handleSubmit}>
        <h1>{t('auth.forgotPassword.title')}</h1>
        {sent ? (
          <p>{t('auth.forgotPassword.resetLinkSent')}</p>
        ) : (
          <>
            <div className="login-field">
              <label htmlFor="email">{t('common.email')}:</label>
              <input type="email" id="email" name="email" required />
            </div>
            <button type="submit">{t('auth.forgotPassword.sendResetLink')}</button>
          </>
        )}
        <Link to="/" className="login-forgot">{t('auth.forgotPassword.backToLogin')}</Link>
      </form>
    </main>
  );
}
