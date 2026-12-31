import Button from '../components/ui/Button.jsx';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { AuthContext } from './AuthContext';
import { useTranslation } from 'react-i18next';

export default function AuthProvider({ children }) {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    apiRequest('/auth/me')
      .then(data => { if (active) setUser(data.user); })
      .catch(error => {
        if (active && error.status !== 401) setError(error.message);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  async function login(credentials) {
    const data = await apiRequest('/auth/login', { method: 'POST', body: { session: credentials } });
    setUser(data.user);
  }

  async function register(credentials) {
    const data = await apiRequest('/auth/signup', { method: 'POST', body: { user: credentials } });
    setUser(data.user);
  }

  async function logout() {
    await apiRequest('/auth/logout', { method: 'DELETE' });
    setUser(null);
  }

  if (loading) return <p role="status">{t('auth.checkingSession')}</p>;
  if (error) return (
    <div role="alert">
      <p>{error}</p>
      <Button onClick={() => { setError(''); setLoading(true); setAttempt(value => value + 1); }}>
        {t('common.tryAgain')}
      </Button>
    </div>
  );

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}
