import { useCallback, useEffect, useRef, useState } from 'react';
import { acquireCable } from '../services/cable';
import { useToast } from '../hooks/useToast';
import { api, getApiError } from '../services/api';
import {
  createConversation,
  getConversations,
  getMessages,
  sendMessage,
} from '../services/chat';
import {
  conversationThread,
  mergeMessages,
  normalizeMessage,
} from './chatData';
import cat from '../assets/Cat1.png';

export function useChat(account) {
  const [users, setUsers] = useState({
    self: { ...account, id: 'self', avatar: cat },
  });
  const [threads, setThreads] = useState([]);
  const [activeThreadId, select] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState('');
  const [isSending, setSending] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const { notifyNewMessage } = useToast();
  const sending = useRef(false);
  const mounted = useRef(false);
  const positions = useRef(new Map());
  const newestMessageIds = useRef(new Map());
  const activeThreadIdRef = useRef(activeThreadId);

  useEffect(() => {
    activeThreadIdRef.current = activeThreadId;
  }, [activeThreadId]);

  const reportError = useCallback((failure) => {
    if (!mounted.current || failure.code === 'ERR_CANCELED') return;
    const { message, fields } = getApiError(failure);
    setError(Object.values(fields).flat().join(' ') || message);
  }, []);

  const rememberUsers = useCallback(
    (people) => {
      setUsers((current) => {
        const next = { ...current };
        for (const user of people.filter(Boolean)) {
          const id = user.id === account.id ? 'self' : String(user.id);
          next[id] = { ...next[id], ...user, id, avatar: cat };
        }
        return next;
      });
    },
    [account.id],
  );

  const addMessages = useCallback(
    (id, messages, live = false) => {
      const previousId = newestMessageIds.current.get(String(id)) || 0;
      newestMessageIds.current.set(
        String(id),
        Math.max(previousId, ...messages.map((message) => Number(message.id))),
      );
      rememberUsers(messages.map((message) => message.sender));
      const incoming = messages.map((message) =>
        normalizeMessage(message, account.id, live),
      );
      setThreads((current) =>
        current.map((thread) =>
          thread.id === String(id)
            ? {
                ...thread,
                messages: mergeMessages(
                  thread.messages,
                  incoming,
                  thread.type === 'channel' ? 50 : Infinity,
                ),
              }
            : thread,
        ),
      );
    },
    [account.id, rememberUsers],
  );

  const loadHistory = useCallback(
    async (id, beforeId, signal) => {
      try {
        const newestSeen = newestMessageIds.current.get(String(id));
        const data = await getMessages(id, beforeId, signal);
        const messages = [...data.messages];
        let olderCursor = data.next_before_id;
        // A reconnect may have missed more than one page. Fetch until we reach
        // a known message, so a long offline period cannot leave a history gap.
        while (
          !beforeId &&
          newestSeen &&
          olderCursor &&
          messages.length &&
          Number(messages[0].id) > newestSeen
        ) {
          const older = await getMessages(id, olderCursor, signal);
          messages.unshift(...older.messages);
          olderCursor = older.next_before_id;
        }
        if (!mounted.current || signal?.aborted) return;
        addMessages(id, messages, Boolean(newestSeen) && !beforeId);
        setThreads((current) =>
          current.map((thread) =>
            thread.id === String(id)
              ? {
                  ...thread,
                  loading: false,
                  historyLoaded: true,
                  nextBeforeId:
                    beforeId || !thread.historyLoaded
                      ? data.next_before_id
                      : thread.nextBeforeId,
                }
              : thread,
          ),
        );
      } catch (failure) {
        reportError(failure);
      }
    },
    [addMessages, reportError],
  );

  const loadDirectory = useCallback(
    async (signal) => {
      try {
        const conversations = await getConversations(signal);
        if (!mounted.current || signal?.aborted) return;
        rememberUsers(
          conversations.flatMap(
            (conversation) => conversation.participants || [],
          ),
        );
        setThreads((current) =>
          conversations.map((conversation) => {
            const existing = current.find(
              (thread) => thread.id === String(conversation.id),
            );
            return {
              ...conversationThread(conversation, account.id),
              ...existing,
            };
          }),
        );
        select(
          (current) =>
            current ||
            String(conversations.find((c) => c.type === 'global')?.id || ''),
        );
      } catch (failure) {
        reportError(failure);
      }
    },
    [account.id, rememberUsers, reportError],
  );

  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- State updates follow awaited network I/O.
    loadDirectory(controller.signal);
    // Discover private conversations started by the other participant.
    const interval = window.setInterval(
      () => loadDirectory(controller.signal),
      15000,
    );
    return () => {
      mounted.current = false;
      controller.abort();
      window.clearInterval(interval);
    };
  }, [loadDirectory]);

  const conversationIds = threads
    .map((thread) => thread.id)
    .sort()
    .join(',');
  useEffect(() => {
    if (!conversationIds) return;
    let active = true;
    const controller = new AbortController();
    const { consumer, release } = acquireCable(account.id);
    const subscriptions = [];
    for (const id of conversationIds.split(',')) {
      subscriptions.push(
        consumer.subscriptions.create(
          { channel: 'ChatChannel', conversation_id: id },
          {
            connected() {
              if (!active) return;
              setConnectionStatus('connected');
              // Merge history after confirmation to recover messages sent offline
              // or between the initial HTTP request and the live subscription.
              loadHistory(id, undefined, controller.signal);
            },
            received(event) {
              if (active && event.type === 'message.created') {
                const message = event.message;
                if (
                  String(message.senderId) !== String(account.id) &&
                  id !== activeThreadIdRef.current
                ) {
                  notifyNewMessage(message.sender?.username);
                }
                addMessages(id, [event.message], true);
              }
            },
            disconnected() {
              if (active) setConnectionStatus('reconnecting');
            },
            rejected() {
              if (active)
                setError(
                  'Chat subscription was rejected. Please sign in again.',
                );
            },
          },
        ),
      );
      // History works even when the WebSocket is unavailable.
      loadHistory(id, undefined, controller.signal);
    }
    return () => {
      active = false;
      controller.abort();
      subscriptions.forEach((subscription) => subscription.unsubscribe());
      release();
    };
  }, [account.id, conversationIds, addMessages, loadHistory, notifyNewMessage]);

  const markRead = useCallback((threadId, visibleMessageIds) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === threadId
          ? {
              ...thread,
              messages: thread.messages.map((message) =>
                visibleMessageIds.has(message.id)
                  ? { ...message, unread: false }
                  : message,
              ),
            }
          : thread,
      ),
    );
  }, []);

  async function openPrivate(user) {
    try {
      const conversation = await createConversation(user.id);
      if (!mounted.current) return;
      rememberUsers(conversation.participants || []);
      setThreads((current) =>
        current.some((thread) => thread.id === String(conversation.id))
          ? current
          : [...current, conversationThread(conversation, account.id)],
      );
      select(String(conversation.id));
      setError('');
    } catch (failure) {
      reportError(failure);
    }
  }

  const active =
    threads.find((thread) => thread.id === activeThreadId) || threads[0];
  function draft(value) {
    if (active) setDrafts((current) => ({ ...current, [active.id]: value }));
  }

  async function send() {
    const id = active?.id;
    const submittedDraft = drafts[id] || '';
    const text = submittedDraft.trim();
    if (!id || !text || sending.current) return;
    sending.current = true;
    setSending(true);
    try {
      const message = await sendMessage(id, text);
      if (!mounted.current) return;
      addMessages(id, [message]);
      setDrafts((current) =>
        current[id] === submittedDraft ? { ...current, [id]: '' } : current,
      );
      setError('');
    } catch (failure) {
      reportError(failure);
    } finally {
      sending.current = false;
      if (mounted.current) setSending(false);
    }
  }

  const searchUsers = useCallback(
    async (query, signal) => {
      const { data } = await api.get('/users', {
        params: { q: query.trim() },
        signal,
      });
      if (signal?.aborted || !mounted.current) return [];
      rememberUsers(data.users);
      return data.users.map((user) => ({
        ...user,
        id: String(user.id),
        avatar: cat,
      }));
    },
    [rememberUsers],
  );

  return {
    users,
    threads,
    active,
    select,
    openPrivate,
    markRead,
    positions,
    draft,
    value: drafts[active?.id] || '',
    send,
    error,
    isSending,
    connectionStatus,
    searchUsers,
    reportError,
    retry: () => {
      setError('');
      loadDirectory();
      for (const thread of threads) loadHistory(thread.id);
    },
    loadOlder: () => active && loadHistory(active.id, active.nextBeforeId),
  };
}
