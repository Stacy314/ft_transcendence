import { useEffect } from 'react';
import { acquireCable } from '../services/cable';
import { usePresenceStore } from '../store/presenceStore';

export function usePresence(accountId) {
  useEffect(() => {
    const { reset, update } = usePresenceStore.getState();
    reset();
    if (!accountId) return;
    let active = true;
    const { consumer, release } = acquireCable(accountId);
    const subscription = consumer.subscriptions.create(
      { channel: 'PresenceChannel' },
      {
        connected() {
          if (!active) return;
          subscription.perform('snapshot');
          subscription.perform('heartbeat');
        },
        received(event) {
          if (!active) return;
          if (event.type === 'presence.snapshot') update(event.users);
          if (event.type === 'presence.changed') update([event]);
        },
        disconnected() {
          if (active) reset();
        },
        rejected() {
          if (active) reset();
        },
      },
    );
    // A client heartbeat expires abandoned sockets even after server crashes.
    const timer = window.setInterval(() => {
      if (consumer.connection.isOpen()) subscription.perform('heartbeat');
    }, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
      subscription.unsubscribe();
      release();
      reset();
    };
  }, [accountId]);
}
