import test from 'node:test';
import assert from 'node:assert/strict';
import {
  conversationThread,
  mergeMessages,
  normalizeMessage,
} from '../src/chat/chatData.js';

const raw = { id: 2, threadId: 1, senderId: 42, text: 'Saved', time: 100 };

test('message IDs match DOM read tracking and own messages are never unread', () => {
  const message = normalizeMessage(raw, 42, true);
  assert.equal(message.id, '2');
  assert.equal(message.threadId, '1');
  assert.equal(message.senderId, 'self');
  assert.equal(message.unread, false);
  assert.equal(normalizeMessage(raw, 99, true).unread, true);
});

test('history and broadcast merge without duplicates or restoring unread flags', () => {
  const incoming = normalizeMessage(raw, 99, true);
  const read = { ...incoming, unread: false };
  const messages = mergeMessages([read], [incoming, incoming]);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].unread, false);
});

test('older history is sorted by server ID', () => {
  const message = normalizeMessage(raw, 42);
  assert.deepEqual(
    mergeMessages([message], [{ ...message, id: '1' }]).map((m) => m.id),
    ['1', '2'],
  );
});

test('Global drops the oldest message at fifty while private history stays intact', () => {
  const history = Array.from({ length: 50 }, (_, index) => ({
    id: String(index + 1),
  }));
  const incoming = [{ id: '51' }];
  const global = mergeMessages(history, incoming, 50);
  assert.equal(global.length, 50);
  assert.equal(global[0].id, '2');
  assert.equal(global.at(-1).id, '51');
  assert.equal(mergeMessages(history, incoming).length, 51);
  // Late broadcasts and stale history cannot bring deleted older messages back.
  assert.deepEqual(mergeMessages(global, [{ id: '1' }], 50), global);
});

test('private conversations display the peer while Global uses a channel', () => {
  const privateThread = conversationThread(
    {
      id: 5,
      type: 'private',
      participants: [
        { id: 42, username: 'Me' },
        { id: 99, username: 'Peer' },
      ],
    },
    42,
  );
  assert.equal(privateThread.label, 'Peer');
  assert.equal(privateThread.peerId, '99');
  assert.equal(
    conversationThread({ id: 1, type: 'global' }, 42).type,
    'channel',
  );
});
