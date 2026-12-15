import cat from '../assets/Cat1.png';

let localMessageSequence = 0;

// Derive the conversation ID from the peer so repeated searches open the same private conversation.
export function privateThread(user) {
  return {
    id: 'dm-' + user.id,
    type: 'private',
    peerId: user.id,
    label: user.username,
    messages: [],
  };
}

// Start with the signed-in account and an empty Global channel until a chat service is connected.
export function loadChat(account) {

  const currentUser = {
    id: 'self',
    username: account.username,
    avatar: cat,
    online: true,
  };

  return {
    users: { self: currentUser },
    threads: [{ id: 'global', type: 'channel', label: 'Global', labelKey: 'chat.global', messages: [] }],
  };
}

// Local messages start as read because the signed-in user sent them.
export function outgoingMessage(threadId, text) {
  return {
    id: crypto.randomUUID?.() ?? String(++localMessageSequence),
    threadId,
    senderId: 'self',
    text,
    time: Date.now(),
    unread: false,
  };
}
