import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Panel from '../../components/ui/Panel.jsx';
import '../login/style.css';
import { useTranslation } from 'react-i18next';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);

  // This placeholder shows confirmation locally. No reset request is sent.
  function handleSubmit(event) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <main className="login-page">
      <Panel as="form" className="login-form" onSubmit={handleSubmit}>
        <h1>{t('auth.forgotPassword.title')}</h1>

        {sent ? (
          <p>{t('auth.forgotPassword.resetLinkSent')}</p>
        ) : (
          <>

          <FormField type="email" id="email" label={t('common.email')} required />
            <Button type="submit">{t('auth.forgotPassword.sendResetLink')}</Button>
          </>
        )}
        <Link to="/" className="login-forgot">
          {t('auth.forgotPassword.backToLogin')}
        </Link>
      </Panel>

    </main>
  );
}
