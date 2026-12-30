import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Toast from './Toast.jsx';
import { ToastContext } from '../../hooks/toastContext.js';

const TOAST_DURATION = 5000;

function NotificationMessage({ messageKey, username }) {
  const { t } = useTranslation();
  return t(messageKey, { username: username || t('notifications.someone') });
}

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback((message, type = 'info') => {
    const id = ++nextId.current;
    setToasts((current) => [...current, { id, message, type }]);
    timers.current.set(
      id,
      window.setTimeout(() => {
        timers.current.delete(id);
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, TOAST_DURATION),
    );
    return id;
  }, []);

  const notifyFriendRequest = useCallback(
    (username) => notify(<NotificationMessage messageKey="notifications.friendRequest" username={username} />),
    [notify],
  );
  const notifyNewMessage = useCallback(
    (username) => notify(<NotificationMessage messageKey="notifications.newMessage" username={username} />),
    [notify],
  );

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current.clear();
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ notify, notifyFriendRequest, notifyNewMessage }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col items-end gap-2"
        aria-live="polite"
        aria-relevant="additions"
      >
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            stacked
            type={toast.type}
            onDismiss={() => dismiss(toast.id)}
          >
            {toast.message}
          </Toast>
        ))}
      </div>
    </ToastContext.Provider>
  );
}