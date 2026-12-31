import { useLayoutEffect, useRef, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import Panel from '../components/ui/Panel.jsx';

function isScrolledToBottom(messageList) {
  const distanceFromBottom =
    messageList.scrollHeight - messageList.clientHeight - messageList.scrollTop;
  // Scroll offsets can be fractional. Allow a small gap when deciding whether to follow new messages.
  return distanceFromBottom < 3;
}

function useThreadScroll(open, thread, positions) {
  const messageListRef = useRef(null);
  const isNearBottom = useRef(true);

  // Restore the last scroll offset before paint. First visits start at the newest message.
  useLayoutEffect(() => {
    if (!open) return;

    const messageList = messageListRef.current;
    messageList.scrollTop =
      positions.current.get(thread.id) ?? messageList.scrollHeight;
    isNearBottom.current = isScrolledToBottom(messageList);

    const resizeObserver = new ResizeObserver(() => {
      if (isNearBottom.current)
        messageList.scrollTop = messageList.scrollHeight;
    });
    resizeObserver.observe(messageList);

    return () => resizeObserver.disconnect();
  }, [open, thread.id, positions]);

  useLayoutEffect(() => {
    if (!open) return;

    const messageList = messageListRef.current;

    // Follow new messages only while the reader stays near the end of the thread.
    if (isNearBottom.current) messageList.scrollTop = messageList.scrollHeight;
    positions.current.set(thread.id, messageList.scrollTop);
  }, [open, thread, positions]);

  function rememberScrollPosition(event) {
    if (!open) return;
    const messageList = event.currentTarget;
    positions.current.set(thread.id, messageList.scrollTop);
    isNearBottom.current = isScrolledToBottom(messageList);
  }

  function scrollToLatestMessage() {
    const messageList = messageListRef.current;
    messageList.scrollTop = messageList.scrollHeight;
  }

  return { messageListRef, rememberScrollPosition, scrollToLatestMessage };
}

function useUnreadMessages(open, thread, messageListRef, markRead) {
  const [hasUnreadBelow, setHasUnreadBelow] = useState(false);

  useLayoutEffect(() => {
    if (!open) return;

    const messageList = messageListRef.current;
    const unreadElements = [...messageList.querySelectorAll('[data-unread]')];
    const visibleMessageIds = new Set();

    // Each callback reports only elements whose visibility changed. Keep the
    // other visible message IDs until the tab can mark them as read.
    // The viewport root also accounts for an inline mobile chat being below the fold.
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > 0)
            visibleMessageIds.add(entry.target.dataset.unread);
          else visibleMessageIds.delete(entry.target.dataset.unread);
        }

        markVisibleMessagesRead();
      },
      { threshold: [0, 0.001] },
    );

    // An inactive browser tab should keep its unread counts until it becomes visible again.
    function markVisibleMessagesRead() {
      if (!document.hidden && visibleMessageIds.size) {
        // The state update may run after this callback clears the original set.
        markRead(thread.id, new Set(visibleMessageIds));
        visibleMessageIds.clear();
      }
    }

    // Offer a jump to the latest message when unread entries sit below the visible history.
    function updateJumpButton() {
      const listBottom = messageList.getBoundingClientRect().bottom;
      setHasUnreadBelow(
        unreadElements.some(
          (messageElement) =>
            messageElement.getBoundingClientRect().top >= listBottom - 1,
        ),
      );
    }

    unreadElements.forEach((messageElement) =>
      visibilityObserver.observe(messageElement),
    );
    updateJumpButton();

    messageList.addEventListener('scroll', updateJumpButton);
    document.addEventListener('visibilitychange', markVisibleMessagesRead);

    return () => {
      visibilityObserver.disconnect();
      messageList.removeEventListener('scroll', updateJumpButton);
      document.removeEventListener('visibilitychange', markVisibleMessagesRead);
    };
  }, [open, thread, messageListRef, markRead]);

  return hasUnreadBelow;
}

function ChatMessage({ message, sender, messageTimeFormatter }) {
  const { t } = useTranslation();

  return (
    <article
      data-unread={message.unread ? message.id : undefined}
      className={message.senderId === 'self' ? 'chat-own' : ''}
    >
      <Avatar size="message" src={sender?.avatar} />
      <div>
        <strong>{sender?.username ?? t('chat.unknownUser')}</strong>{' '}
        <time dateTime={new Date(message.time).toISOString()}>
          {messageTimeFormatter.format(message.time)}
        </time>
        <p>{message.text}</p>
      </div>
    </article>
  );
}

export default function ChatThread({
  open,
  thread,
  users,
  positions,
  markRead,
  onLoadOlder,
}) {
  const { t, i18n } = useTranslation();
  const messageTimeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.resolvedLanguage, {
        hour: '2-digit',
        minute: '2-digit',
      }),
    [i18n.resolvedLanguage],
  );
  const threadLabel = thread.labelKey
    ? t(thread.labelKey)
    : thread.label;
  const { messageListRef, rememberScrollPosition, scrollToLatestMessage } =
    useThreadScroll(open, thread, positions);
  const hasUnreadBelow = useUnreadMessages(
    open,
    thread,
    messageListRef,
    markRead,
  );

  return (
    <div className="chat-history">
      <Panel
        variant="well"
        className="chat-log"
        ref={messageListRef}
        role="region"
        aria-label={t('chat.threadMessages', { name: threadLabel })}
        tabIndex={0}
        onScroll={rememberScrollPosition}
      >
        {thread.loading && <p role="status">{t('chat.loadingMessages')}</p>}
        {thread.nextBeforeId && (
          <Button variant="plain" onClick={onLoadOlder}>{t('chat.loadOlderMessages')}</Button>
        )}
        {!thread.loading && !thread.messages.length && (
          <p>
            {thread.type === 'channel'
              ? t('chat.noMessagesYet')
              : t('chat.startConversation', { name: threadLabel })}
          </p>
        )}

        {thread.messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            sender={users[message.senderId]}
            messageTimeFormatter={messageTimeFormatter}
          />
        ))}
      </Panel>

      {hasUnreadBelow && (
        <Button variant="compact" size="sm" className="chat-jump" onClick={scrollToLatestMessage}>
          {t('chat.newMessages')} ↓
        </Button>
      )}
    </div>
  );
}
