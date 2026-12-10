import { useCallback, useRef, useState } from 'react';
import { loadChat, outgoingMessage, privateThread } from './chatData';

export function useChat(account) {

  const [initialChat] = useState(() => loadChat(account));
  const users = initialChat.users;
  const [threads, setThreads] = useState(initialChat.threads);
  const [activeThreadId, select] = useState('global');
  const [drafts, setDrafts] = useState({});

  // Keep a separate scroll offset for each conversation, including across sidebar toggles.
  const positions = useRef(new Map());

  // Clear unread flags only for the message IDs the thread has observed in view.
  const markRead = useCallback((threadId, visibleMessageIds) => {
    setThreads((currentThreads) =>
      currentThreads.map((thread) =>
        thread.id === threadId
          ? {
              ...thread,
              messages: thread.messages.map((message) =>
                visibleMessageIds.has(message.id) && message.unread
                  ? { ...message, unread: false }
                  : message,
              ),
            }
          : thread,
      ),
    );
  }, []);

  function openPrivate(user) {

    const directThread = privateThread(user);

    setThreads((currentThreads) =>
      currentThreads.some((thread) => thread.id === directThread.id)
        ? currentThreads
        : [...currentThreads, directThread],
    );

    select(directThread.id);
  }

  // Switching conversations keeps the unfinished text for each one.
  function draft(value) {
    setDrafts((currentDrafts) => ({
      ...currentDrafts,
      [activeThreadId]: value,
    }));
  }

  // Append to the active thread and clear only its draft after accepting the text.
  function send() {

    const text = drafts[activeThreadId]?.trim();
    if (!text) return;

    const message = outgoingMessage(activeThreadId, text);

    setThreads((currentThreads) =>
      currentThreads.map((thread) =>
        thread.id === activeThreadId
          ? { ...thread, messages: [...thread.messages, message] }
          : thread,
      ),
    );

    draft('');
  }

  return {
    users,
    threads,
    active: threads.find((thread) => thread.id === activeThreadId),
    select,
    openPrivate,
    markRead,
    positions,
    draft,
    value: drafts[activeThreadId] || '',
    send,
  };
}
