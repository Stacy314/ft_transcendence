import { useEffect, useRef, useState } from 'react';
import Button from '../components/ui/Button';
import ChatThread from './ChatThread';
import { useChat } from './useChat';
import { usePresenceStore } from '../store/presenceStore';
// Keep the sprite as a separate file so each icon can reference its symbol by name.
import icons from './chat-icons.svg?no-inline';
import './chat.css';
import { useTranslation } from 'react-i18next'; 

function Icon({ name, size = 16 }) {
  return (
    <svg aria-hidden="true" width={size} height={size}>
      <use href={icons + '#' + name} width={size} height={size} />
    </svg>
  );
}

function UnreadCount({ unreadCount }) {
  const { t } = useTranslation();
  return unreadCount > 0 ? (
    <span className="chat-count" aria-label={t('chat.unreadCount', { count: unreadCount })}>
      {unreadCount}
    </span>
  ) : null;
}

function Status({ userId }) {
  const { t } = useTranslation(); 
  const online = usePresenceStore(
    (state) => state.statuses[String(userId)]?.online,
  );
  return (
    <span className="chat-status" data-online={online}>
      {online == null ? t('chat.statusUnavailable') : online ? t('chat.online') : t('chat.offline')}
    </span>
  );
}

function Person({ user, selected, unreadCount, onClick }) {
  // Search results and private conversations share this row. Only a conversation
  // has a selected state and an unread count.
  return (
    <button className="chat-person" onClick={onClick} aria-pressed={selected}>
      <img src={user.avatar} alt="" />
      <b>{user.username}</b>
      <Status userId={user.id} />
      <UnreadCount unreadCount={unreadCount} />
    </button>
  );
}

function UserSearch({ searchUsers, reportError, onOpenPrivate }) {

  const { t } = useTranslation();
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchButtonRef = useRef(null);

  const [matchingUsers, setMatchingUsers] = useState([]);
  const [isSearching, setSearching] = useState(false);

  useEffect(() => {
    if (!isSearchOpen) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchUsers(query, controller.signal);
        if (!controller.signal.aborted) setMatchingUsers(results);
      } catch (error) {
        if (!controller.signal.aborted) reportError(error);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [isSearchOpen, query, searchUsers, reportError]);

  // Closing the search removes its input. Return focus to the button so
  // keyboard users can continue from the same place in the sidebar.
  function closeSearch() {
    setSearchOpen(false);
    setQuery('');
    searchButtonRef.current?.focus();
  }

  return (
    <>
      <button
        ref={searchButtonRef}
        className="chat-search-toggle"
        aria-expanded={isSearchOpen}
        onClick={() => (isSearchOpen ? closeSearch() : setSearchOpen(true))}
      >
        <Icon name="search" />
        {t('chat.findUser')}
      </button>

      {isSearchOpen && (
        <div className="chat-search">
          <input
            autoFocus
            type="search"
            value={query}
            aria-label={t('chat.searchByUsername')}
            placeholder={t('chat.searchByUsername')}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') closeSearch();
            }}
          />

          {matchingUsers.map((user) => (
            <Person
              key={user.id}
              user={user}
              onClick={() => {
                onOpenPrivate(user);
                closeSearch();
              }}
            />
          ))}
          {isSearching ? (
            <p role="status">{t('chat.searching')}</p>
          ) : (
            !matchingUsers.length && <p role="status">{t('chat.noUsersFound')}</p>
          )}
        </div>
      )}
    </>
  );
}

function ConversationDirectory({ chat, unreadCountsByThread }) {
  const { t } = useTranslation();
  const channels = chat.threads.filter((thread) => thread.type === 'channel');

  const channelUnread = channels.reduce(
    (total, thread) => total + unreadCountsByThread[thread.id],
    0,
  );

  return (
    <div className="chat-directory">
      <label htmlFor="chat-channel">
        {t('chat.channels')} <UnreadCount unreadCount={channelUnread} />
      </label>
      <div
        className={
          'chat-channel ' + (chat.active.type === 'channel' ? 'selected' : '')
        }
      >
        <Icon name="globe" />
        {/* A private conversation leaves the channel picker on its placeholder. */}
        <select
          id="chat-channel"
          value={chat.active.type === 'channel' ? chat.active.id : ''}
          onChange={(event) => chat.select(event.target.value)}
        >
          <option value="" disabled>
            {t('chat.chooseChannel')}
          </option>
          {channels.map((thread) => (
            <option key={thread.id} value={thread.id}>
              {thread.labelKey ? t(thread.labelKey) : thread.label}
              {unreadCountsByThread[thread.id]
                ? ' (' + t('chat.unreadCount', { count: unreadCountsByThread[thread.id] }) + ')'
                : ''}
            </option>
          ))}
        </select>
      </div>

      <h3>{t('chat.privateMessages')}</h3>
      {chat.threads
        .filter((thread) => thread.type === 'private')
        .map((thread) => (
          <Person
            key={thread.id}
            user={chat.users[thread.peerId]}
            unreadCount={unreadCountsByThread[thread.id]}
            selected={thread.id === chat.active.id}
            onClick={() => chat.select(thread.id)}
          />
        ))}
    </div>
  );
}

function useSidebarVisibility(accountId) {
  // Each account remembers its own choice when several people share a browser.
  const storageKey = 'gotchi.chat.open.' + accountId;

  const [open, setOpen] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === 'true' || saved === 'false') return saved === 'true';
    } catch {
      // Storage can be unavailable in private browsing.
    }

    // With no saved choice, start open on desktop and collapsed on smaller screens.
    return window.matchMedia('(min-width: 900px)').matches;
  });

  const collapseButtonRef = useRef(null);
  const openButtonRef = useRef(null);

  // Keep the page's initial focus. After a toggle, React first reveals the
  // other button, then the effect moves focus to it without scrolling the page.
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (restoreFocus.current)
      (open ? collapseButtonRef : openButtonRef).current?.focus({
        preventScroll: true,
      });
  }, [open]);

  // Apply the toggle even if the browser cannot save it for the next visit.
  function toggle() {
    restoreFocus.current = true;
    try {
      localStorage.setItem(storageKey, String(!open));
    } catch {
      // React state still records the choice for this visit.
    }
    setOpen(!open);
  }

  return { open, toggle, openButtonRef, collapseButtonRef };
}

function getUnreadCounts(threads) {
  // Derive badges from the message flags so marking a message as read also
  // updates its conversation badge and the total on the closed chat button.
  const unreadCountsByThread = Object.fromEntries(
    threads.map((thread) => [
      thread.id,
      thread.messages.filter((message) => message.unread).length,
    ]),
  );

  const totalUnread = Object.values(unreadCountsByThread).reduce(
    (sum, unreadCount) => sum + unreadCount,
    0,
  );

  return { unreadCountsByThread, totalUnread };
}

function MessageComposer({
  threadLabel,
  draftText,
  onDraftChange,
  onSend,
  isSending,
}) {
  // useChat keeps a draft for each thread. Switching conversations restores
  // that thread's unfinished text in the same input.
  const { t } = useTranslation();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <textarea
        rows={1}
        maxLength={2000}
        readOnly={isSending}
        aria-busy={isSending || undefined}
        value={draftText}
        aria-label={t('chat.messageTo', { name: threadLabel })}
        placeholder={t('chat.messageTo', { name: threadLabel }) + '…'}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={(event) => {
          // Shift+Enter inserts a line break. An input method may also use
          // Enter to confirm a character while the user is still composing.
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            onSend();
          }
        }}
      />

      <Button type="submit" disabled={!draftText.trim() || isSending}>
        <Icon name="plane" size={14} />
        {t('chat.send')}
      </Button>
    </form>
  );
}

export default function ChatSidebar({ account }) {
  const { t } = useTranslation();
  const chat = useChat(account);
  const errorMessage = chat.error
    ? t(chat.error, { defaultValue: chat.error })
    : '';
  const { open, toggle, openButtonRef, collapseButtonRef } =
    useSidebarVisibility(account.id);
  const { unreadCountsByThread, totalUnread } = getUnreadCounts(chat.threads);
  if (!chat.active)
    return (
      <aside aria-label={t('chat.chat')}>
        <p role={chat.error ? 'alert' : 'status'}>
          {errorMessage || t('chat.loadingChat')}
        </p>
        {chat.error && <button onClick={chat.retry}>{t('chat.retryChat')}</button>}
      </aside>
    );
  const peer = chat.users[chat.active.peerId];

  // The desktop layout reserves sidebar space only while data-open is true.
  return (
    <div className="chat-dock" data-open={open}>
      <button
        ref={openButtonRef}
        hidden={open}
        className="chat-launcher"
        aria-label={t('chat.open') + ', ' + t('chat.unreadCount', { count: totalUnread })}
        aria-expanded={open}
        aria-controls="gotchi-chat"
        onClick={toggle}
      >
        <Icon name="chat" size={26} />
        <UnreadCount unreadCount={totalUnread} />
      </button>

      {/* Keep the panel mounted when collapsed. The inert attribute keeps its
          hidden controls out of the keyboard tab order. */}
      <aside
        id="gotchi-chat"
        aria-label={t('chat.chat')}
        className="chat-sidebar"
        inert={!open}
      >
        <header>
          <Icon name="chat" size={24} />
          <h2>{t('chat.chat')}</h2>
          <button
            ref={collapseButtonRef}
            aria-label={t('chat.collapse')}
            aria-expanded={open}
            onClick={toggle}
          >
            <Icon name="arrow" size={13} />
          </button>
        </header>

        {chat.error && (
          <p role="alert">
            {errorMessage} <button onClick={chat.retry}>{t('common.tryAgain')}</button>
          </p>
        )}
        <p role="status">
          {chat.connectionStatus === 'connected'
            ? t('chat.connected')
            : t('chat.connecting')}
        </p>
        <div className="chat-picker">
          <UserSearch
            searchUsers={chat.searchUsers}
            reportError={chat.reportError}
            onOpenPrivate={chat.openPrivate}
          />
          <ConversationDirectory
            chat={chat}
            unreadCountsByThread={unreadCountsByThread}
          />
        </div>

        <h3 className="chat-title">
          {peer ? <img src={peer.avatar} alt="" /> : <Icon name="globe" />}
          {peer ? '@' : ''}
          {chat.active.labelKey ? t(chat.active.labelKey) : chat.active.label}
          {peer && <Status userId={peer.id} />}
        </h3>
        {/* Switching threads gives the message list fresh scroll observers.
            The hook keeps each thread's scroll position for the return visit. */}
        <ChatThread
          open={open}
          key={chat.active.id}
          thread={chat.active}
          users={chat.users}
          markRead={chat.markRead}
          positions={chat.positions}
          onLoadOlder={chat.loadOlder}
        />

        <MessageComposer
          threadLabel={
            chat.active.labelKey
              ? t(chat.active.labelKey)
              : chat.active.label
          }
          draftText={chat.value}
          onDraftChange={chat.draft}
          onSend={chat.send}
          isSending={chat.isSending}
        />
      </aside>
    </div>
  );
}
