import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from './useToast';
import { apiRequest } from '../api/client';
import { acquireCable } from '../services/cable';

export function useFriendRequestNotifications(accountId) {
  const { notifyFriendRequest } = useToast();
  const queryClient = useQueryClient();
  const previousRequestIds = useRef(null);
  const previousAccountId = useRef(accountId);
  const notifiedRequestIds = useRef(new Set());

  const friendsQuery = useQuery({
    queryKey: ['friends', accountId],
    queryFn: () => apiRequest('/friends'),
    enabled: Boolean(accountId),
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (!accountId || !friendsQuery.data) return;

    const incoming = friendsQuery.data.incoming_requests ?? [];
    const currentRequestIds = new Set(incoming.map((request) => String(request.id)));

    if (previousAccountId.current !== accountId || previousRequestIds.current === null) {
      previousAccountId.current = accountId;
      previousRequestIds.current = currentRequestIds;
      notifiedRequestIds.current = new Set();
      return;
    }

    incoming.forEach((request) => {
      const requestId = String(request.id);
      if (!previousRequestIds.current.has(requestId) && !notifiedRequestIds.current.has(requestId)) {
        notifyFriendRequest(request.user?.username);
        notifiedRequestIds.current.add(requestId);
      }
    });

    previousRequestIds.current = currentRequestIds;
  }, [accountId, friendsQuery.data, notifyFriendRequest]);

  useEffect(() => {
    if (!accountId) return undefined;

    let active = true;
    const { consumer, release } = acquireCable(accountId);
    const subscription = consumer.subscriptions.create(
      { channel: 'FriendshipsChannel' },
      {
        received(event) {
          if (!active || event.type !== 'friend_request.created') return;

          const requestId = String(event.request_id);
          if (notifiedRequestIds.current.has(requestId)) return;
          notifiedRequestIds.current.add(requestId);
          notifyFriendRequest(event.username);
          queryClient.invalidateQueries({ queryKey: ['friends', accountId] });
        },
      },
    );

    return () => {
      active = false;
      subscription.unsubscribe();
      release();
    };
  }, [accountId, notifyFriendRequest, queryClient]);
}
