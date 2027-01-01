// DOM data attributes and read tracking use string IDs.
export function normalizeMessage(message, accountId, unread = false) {
  return {
    ...message,
    id: String(message.id),
    threadId: String(message.threadId),
    senderId:
      message.senderId === accountId ? 'self' : String(message.senderId),
    unread: unread && message.senderId !== accountId,
  };
}

// History, POST responses and broadcasts can all contain the same message.
export function mergeMessages(current, incoming, limit = Infinity) {
  const messages = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) {
    if (!messages.has(message.id)) messages.set(message.id, message);
  }
  return [...messages.values()]
    .sort((a, b) => Number(a.id) - Number(b.id))
    .slice(-limit);
}

export function conversationThread(conversation, accountId) {
  const peer = conversation.participants?.find(
    (user) => user.id !== accountId
  );

  return {
    id: String(conversation.id),
    type: conversation.type === 'global' ? 'channel' : 'private',
    peerId: peer ? String(peer.id) : undefined,
    label:
      peer?.username ||
      (conversation.type === 'global' ? 'Global' : 'Private conversation'),
    labelKey:
      conversation.type === 'global'
        ? 'chat.global'
        : peer?.username
          ? undefined
          : 'chat.privateConversation',
    messages: [],
    loading: true,
  };
}
