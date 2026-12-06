import { useLayoutEffect, useRef, useState } from 'react';

const clock = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
});

export default function ChatThread({
  open,
  thread,
  users,
  positions,
  markRead,
}) {
  const list = useRef(null);
  const follow = useRef(true);
  const [below, setBelow] = useState(false);

  // Restore the last scroll offset before paint. First visits start at the newest message.
  useLayoutEffect(() => {
    if (!open) return;
    const el = list.current;
    el.scrollTop = positions.current.get(thread.id) ?? el.scrollHeight;
    follow.current = el.scrollHeight - el.clientHeight - el.scrollTop < 3;
    const resize = new ResizeObserver(() => {
      if (follow.current) el.scrollTop = el.scrollHeight;
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [open, thread.id, positions]);

  useLayoutEffect(() => {
    if (!open) return;
    const el = list.current;
    // Follow new messages only while the reader stays near the end of the thread.
    if (follow.current) el.scrollTop = el.scrollHeight;
    positions.current.set(thread.id, el.scrollTop);
    const unread = [...el.querySelectorAll('[data-unread]')];
    const seen = new Set();
    // The viewport root also accounts for an inline mobile chat being below the fold.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > 0)
            seen.add(entry.target.dataset.unread);
          else seen.delete(entry.target.dataset.unread);
        }
        readVisible();
      },
      { threshold: [0, 0.001] },
    );
    // An inactive browser tab should keep its unread counts until it becomes visible again.
    function readVisible() {
      if (!document.hidden && seen.size) {
        markRead(thread.id, new Set(seen));
        seen.clear();
      }
    }
    // Offer a jump to the latest message when unread entries sit below the visible history.
    function updateJump() {
      const edge = el.getBoundingClientRect().bottom;
      setBelow(
        unread.some((node) => node.getBoundingClientRect().top >= edge - 1),
      );
    }
    unread.forEach((n) => observer.observe(n));
    updateJump();
    el.addEventListener('scroll', updateJump);
    document.addEventListener('visibilitychange', readVisible);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', updateJump);
      document.removeEventListener('visibilitychange', readVisible);
    };
  }, [open, thread, positions, markRead]);

  return (
    <div className="chat-history">
      <div
        className="chat-log"
        ref={list}
        role="region"
        aria-label={thread.label + ' messages'}
        tabIndex={0}
        onScroll={() => {
          if (!open) return;
          const el = list.current;
          positions.current.set(thread.id, el.scrollTop);
          follow.current = el.scrollHeight - el.clientHeight - el.scrollTop < 3;
        }}
      >
        {!thread.messages.length && (
          <p>
            {thread.type === 'channel'
              ? 'No messages yet.'
              : 'Start your conversation with ' + thread.label + '.'}
          </p>
        )}
        {thread.messages.map((m) => (
          <article
            key={m.id}
            data-unread={m.unread ? m.id : undefined}
            className={m.senderId === 'self' ? 'chat-own' : ''}
          >
            <img src={users[m.senderId].avatar} alt="" />
            <div>
              <strong>{users[m.senderId].username}</strong>{' '}
              <time dateTime={new Date(m.time).toISOString()}>
                {clock.format(m.time)}
              </time>
              <p>{m.text}</p>
            </div>
          </article>
        ))}
      </div>
      {below && (
        <button
          className="chat-jump"
          onClick={() => {
            list.current.scrollTop = list.current.scrollHeight;
          }}
        >
          Neue Nachrichten ↓
        </button>
      )}
    </div>
  );
}
