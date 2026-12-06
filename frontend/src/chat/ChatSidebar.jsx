import { useEffect, useRef, useState } from 'react';
import Button from '../components/ui/Button';
import ChatThread from './ChatThread';
import { useChat } from './useChat';
import icons from './chat-icons.svg?no-inline';
import './chat.css';

function Icon({ name, size = 16 }) {
  return (
    <svg aria-hidden="true" width={size} height={size}>
      <use href={icons + '#' + name} width={size} height={size} />
    </svg>
  );
}

function Count({ n }) {
  return n > 0 ? (
    <span className="chat-count" aria-label={n + ' unread'}>
      {n}
    </span>
  ) : null;
}

function Status({ online }) {
  return (
    <span className="chat-status" data-online={online}>
      {online ? 'Online' : 'Offline'}
    </span>
  );
}

function Person({ user, selected, n, onClick }) {
  return (
    <button className="chat-person" onClick={onClick} aria-pressed={selected}>
      <img src={user.avatar} alt="" />
      <b>{user.username}</b>
      <Status online={user.online} />
      <Count n={n} />
    </button>
  );
}

function ConversationPicker({ chat, counts }) {
  const [searching, search] = useState(false);
  const [query, setQuery] = useState('');
  const toggle = useRef(null);
  const channels = chat.threads.filter((t) => t.type === 'channel');
  // Filter the local username list as the user types and exclude the signed-in account.
  const results = Object.values(chat.users).filter(
    (u) =>
      u.id !== 'self' &&
      u.username.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const channelUnread = channels.reduce((n, t) => n + counts[t.id], 0);
  // Return keyboard focus to the search button after closing the results.
  function closeSearch() {
    search(false);
    setQuery('');
    toggle.current?.focus();
  }
  return (
    <div className="chat-picker">
      <button
        ref={toggle}
        className="chat-search-toggle"
        aria-expanded={searching}
        onClick={() => (searching ? closeSearch() : search(true))}
      >
        <Icon name="search" />
        Find a user
      </button>
      {searching && (
        <div className="chat-search">
          <input
            autoFocus
            type="search"
            value={query}
            aria-label="Search by username"
            placeholder="Search by username"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') closeSearch();
            }}
          />
          {results.map((u) => (
            <Person
              key={u.id}
              user={u}
              onClick={() => {
                chat.openPrivate(u);
                closeSearch();
              }}
            />
          ))}
          {!results.length && <p role="status">No users found.</p>}
        </div>
      )}
      <div className="chat-directory">
        <label htmlFor="chat-channel">
          Channels <Count n={channelUnread} />
        </label>
        <div
          className={
            'chat-channel ' + (chat.active.type === 'channel' ? 'selected' : '')
          }
        >
          <Icon name="globe" />
          <select
            id="chat-channel"
            value={chat.active.type === 'channel' ? chat.active.id : ''}
            onChange={(e) => chat.select(e.target.value)}
          >
            <option value="" disabled>
              Choose a channel
            </option>
            {channels.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
                {counts[t.id] ? ' (' + counts[t.id] + ' unread)' : ''}
              </option>
            ))}
          </select>
        </div>
        <h3>Private Messages</h3>
        {chat.threads
          .filter((t) => t.type === 'private')
          .map((t) => (
            <Person
              key={t.id}
              user={chat.users[t.peerId]}
              n={counts[t.id]}
              selected={t.id === chat.active.id}
              onClick={() => chat.select(t.id)}
            />
          ))}
      </div>
    </div>
  );
}

export default function ChatSidebar({ account }) {
  const chat = useChat(account);
  // Keep the sidebar preference per account on shared browsers.
  const storageKey = 'gotchi.chat.open.' + account.id;
  const [open, setOpen] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === 'true' || saved === 'false') return saved === 'true';
    } catch {
      // Storage can be unavailable in private browsing.
    }
    return window.matchMedia('(min-width: 900px)').matches;
  });
  const fold = useRef(null);
  const launcher = useRef(null);
  // Move focus between the header control and launcher only after a deliberate toggle.
  const restoreFocus = useRef(false);
  useEffect(() => {
    if (restoreFocus.current)
      (open ? fold : launcher).current?.focus({ preventScroll: true });
  }, [open]);
  // Both controls share the same preference; drafts and threads live in the chat hook.
  function toggle() {
    restoreFocus.current = true;
    try {
      localStorage.setItem(storageKey, String(!open));
    } catch {
      // The in-memory preference still works.
    }
    setOpen(!open);
  }
  const counts = Object.fromEntries(
    chat.threads.map((t) => [t.id, t.messages.filter((m) => m.unread).length]),
  );
  // The collapsed launcher shows the combined unread count across conversations.
  const totalUnread = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const peer = chat.users[chat.active.peerId];
  // The desktop layout reserves sidebar space only while data-open is true.
  return (
    <div className="chat-dock" data-open={open}>
      <button
        ref={launcher}
        hidden={open}
        className="chat-launcher"
        aria-label={'Open chat, ' + totalUnread + ' unread'}
        aria-expanded={open}
        aria-controls="gotchi-chat"
        onClick={toggle}
      >
        <Icon name="chat" size={26} />
        <Count n={totalUnread} />
      </button>
      <aside
        id="gotchi-chat"
        aria-label="Chat"
        className="chat-sidebar"
        inert={!open}
      >
        <header>
          <Icon name="chat" size={24} />
          <h2>Chat</h2>
          <button
            ref={fold}
            aria-label="Collapse chat"
            aria-expanded={open}
            onClick={toggle}
          >
            <Icon name="arrow" size={13} />
          </button>
        </header>
        <ConversationPicker chat={chat} counts={counts} />
        <h3 className="chat-title">
          {peer ? <img src={peer.avatar} alt="" /> : <Icon name="globe" />}
          {peer ? '@' : ''}
          {chat.active.label}
          {peer && <Status online={peer.online} />}
        </h3>
        <ChatThread
          open={open}
          key={chat.active.id}
          thread={chat.active}
          users={chat.users}
          markRead={chat.markRead}
          positions={chat.positions}
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            chat.send();
          }}
        >
          <textarea
            rows={1}
            value={chat.value}
            aria-label={'Message ' + chat.active.label}
            placeholder={'Message ' + chat.active.label + '…'}
            onChange={(e) => chat.draft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                chat.send();
              }
            }}
          />
          <Button type="submit" disabled={!chat.value.trim()}>
            <Icon name="plane" size={14} />
            Send
          </Button>
        </form>
      </aside>
    </div>
  );
}
