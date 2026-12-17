import { api } from './api';

export async function getConversations(signal) {
  const conversations = [];
  let before_id;
  do {
    const { data } = await api.get('/conversations', {
      params: { before_id },
      signal,
    });
    conversations.push(...data.conversations);
    before_id = data.next_before_id;
  } while (before_id);
  return conversations;
}

export async function getMessages(id, beforeId, signal) {
  const { data } = await api.get(`/conversations/${id}/messages`, {
    params: { before_id: beforeId },
    signal,
  });
  return data;
}

export async function createConversation(userId) {
  const { data } = await api.post('/conversations', {
    conversation: { user_id: userId },
  });
  return data.conversation;
}

export async function sendMessage(id, text) {
  const { data } = await api.post(`/conversations/${id}/messages`, {
    message: { text },
  });
  return data.message;
}
