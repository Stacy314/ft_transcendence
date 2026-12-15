import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button.jsx';
import FormError from '../../components/ui/FormError.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Panel from '../../components/ui/Panel.jsx';
import { useLoginForm } from './useLoginForm';
import './style.css';

function LoginModeSwitch({ isLogin, disabled, onSelectMode }) {
  const { t } = useTranslation();

  return (
    <div
      className="login-mode-switch relative z-1 grid grid-cols-[1fr_1fr] justify-self-start"
      role="group"
      aria-label={t('auth.authMode')}
    >
      <Button
        variant="tab"
        aria-pressed={isLogin}
        disabled={disabled}
        onClick={() => onSelectMode('login')}
      >
        {t('auth.signIn')}
      </Button>
      <Button
        variant="tab"
        aria-pressed={!isLogin}
        disabled={disabled}
        onClick={() => onSelectMode('register')}
      >
        {t('auth.register')}
      </Button>
    </div>
  );
}

// Both modes share the same form state. Registration-only fields stay hidden during login.
function LoginFormFields({ isLogin, form, fieldErrors, readOnly, onChange }) {
  const { t } = useTranslation();

  function translateError(error) {
    return error?.key ? t(error.key, error.values) : error;
  }

  return (
    <>
      <FormField
        id="username"
        label={`${t('common.username')}:`}
        value={form.username}
        onChange={onChange}
        error={translateError(fieldErrors.username)}
        readOnly={readOnly}
        autoComplete="username"
      />
      <FormField
        id="email"
        label={`${t('common.email')}:`}
        type="email"
        value={form.email}
        onChange={onChange}
        error={translateError(fieldErrors.email)}
        readOnly={readOnly}
        hidden={isLogin}
        autoComplete="email"
      />
      <FormField
        id="password"
        label={`${t('auth.password')}:`}
        type="password"
        value={form.password}
        onChange={onChange}
        error={translateError(fieldErrors.password)}
        readOnly={readOnly}
        autoComplete={isLogin ? 'current-password' : 'new-password'}
      />
      <FormField
        id="passwordConfirmation"
        label={`${t('auth.confirmPassword')}:`}
        type="password"
        value={form.passwordConfirmation}
        onChange={onChange}
        error={translateError(fieldErrors.passwordConfirmation)}
        readOnly={readOnly}
        hidden={isLogin}
        autoComplete="new-password"
      />
    </>
  );
}

function getSubmitLabel(isLogin, isPending, t) {
  if (isLogin) return isPending ? t('auth.loggingIn') : t('auth.signIn');

  return isPending ? t('auth.creatingAccount') : t('auth.register');
}

export default function Login({ initialMode = 'login' }) {
  const { t } = useTranslation();
  // The form hook handles validation so field errors render beside their inputs.
  const {
    isLogin,
    form,
    fieldErrors,
    formError,
    isPending,
    selectMode,
    updateField,
    submitForm,
  } = useLoginForm(initialMode);

  return (
    <main className="login-page">
      <LoginModeSwitch
        isLogin={isLogin}
        disabled={isPending}
        onSelectMode={selectMode}
      />

      <Panel
        as="form"
        variant="tabbed"
        className="login-form"
        onSubmit={submitForm}
        noValidate
      >
        <LoginFormFields
          isLogin={isLogin}
          form={form}
          fieldErrors={fieldErrors}
          readOnly={isPending}
          onChange={updateField}
        />

        {formError && <FormError>{t(formError)}</FormError>}

        <Button type="submit" busy={isPending}>
          {getSubmitLabel(isLogin, isPending, t)}
        </Button>
      </Panel>

      {isLogin && (
        <Link to="/forgot-password" className="login-forgot">
          {t('auth.forgotPassword.title')}
        </Link>
      )}
    </main>
  );
}
