import { useCallback, useRef, useState } from 'react';
import { loadChat, outgoingMessage, privateThread } from './chatData';

export function useChat(account) {
  const [initial] = useState(() => loadChat(account));
  const users = initial.users;
  const [threads, setThreads] = useState(initial.threads);
  const [activeId, select] = useState('global');
  const [drafts, setDrafts] = useState({});
  // Keep a separate scroll offset for each conversation, including across sidebar toggles.
  const positions = useRef(new Map());
  // Clear unread flags only for the message IDs the thread has observed in view.
  const markRead = useCallback((id, seen) => {
    setThreads((all) =>
      all.map((t) =>
        t.id === id
          ? {
              ...t,
              messages: t.messages.map((m) =>
                seen.has(m.id) && m.unread ? { ...m, unread: false } : m,
              ),
            }
          : t,
      ),
    );
  }, []);

  function openPrivate(user) {
    const dm = privateThread(user);
    setThreads((all) => (all.some((t) => t.id === dm.id) ? all : [...all, dm]));
    select(dm.id);
  }

  // Switching conversations keeps the unfinished text for each one.
  function draft(value) {
    setDrafts((all) => ({ ...all, [activeId]: value }));
  }
  // Append to the active thread and clear only its draft after accepting the text.
  function send() {
    const text = drafts[activeId]?.trim();
    if (!text) return;
    const message = outgoingMessage(activeId, text);
    setThreads((all) =>
      all.map((t) =>
        t.id === activeId ? { ...t, messages: [...t.messages, message] } : t,
      ),
    );
    draft('');
  }
  return {
    users,
    threads,
    active: threads.find((t) => t.id === activeId),
    select,
    openPrivate,
    markRead,
    positions,
    draft,
    value: drafts[activeId] || '',
    send,
  };
}
