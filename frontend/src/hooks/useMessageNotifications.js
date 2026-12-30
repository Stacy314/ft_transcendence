import { useEffect } from 'react';
import { acquireCable } from '../services/cable';
import { getConversations } from '../services/chat';
import { useToast } from './useToast';

export function useMessageNotifications(accountId, enabled = true) {
  const { notifyNewMessage } = useToast();

  useEffect(() => {
    if (!accountId || !enabled) return;

    let active = true;
    const controller = new AbortController();
    const { consumer, release } = acquireCable(accountId);
    const subscriptions = new Map();

    async function subscribeToConversations() {
      try {
        const conversations = await getConversations(controller.signal);
        if (!active) return;

        for (const conversation of conversations) {
          const id = String(conversation.id);
          if (subscriptions.has(id)) continue;

          const subscription = consumer.subscriptions.create(
            { channel: 'ChatChannel', conversation_id: id },
            {
              received(event) {
                const message = event.message;
                if (
                  active &&
                  event.type === 'message.created' &&
                  String(message.senderId) !== String(accountId)
                ) {
                  notifyNewMessage(message.sender?.username);
                }
              },
            },
          );
          subscriptions.set(id, subscription);
        }
      } catch {
        // Background notifications should not interrupt the current page.
      }
    }

    subscribeToConversations();
    const interval = window.setInterval(subscribeToConversations, 15000);

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(interval);
      subscriptions.forEach((subscription) => subscription.unsubscribe());
      release();
    };
  }, [accountId, enabled, notifyNewMessage]);
}