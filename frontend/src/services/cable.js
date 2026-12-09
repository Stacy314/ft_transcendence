import { createConsumer } from '@rails/actioncable';

let shared;

// Presence owns a reference across routes; chat shares its authenticated socket.
export function acquireCable(accountId) {
  if (!shared || shared.accountId !== accountId) {
    shared?.consumer.disconnect();
    shared = { accountId, consumer: createConsumer('/cable'), references: 0 };
  }
  const entry = shared;
  entry.references += 1;
  return {
    consumer: entry.consumer,
    release() {
      entry.references -= 1;
      if (entry.references === 0) {
        entry.consumer.disconnect();
        if (shared === entry) shared = undefined;
      }
    },
  };
}
