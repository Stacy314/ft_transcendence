import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/useMe';
import { apiRequest } from '../../api/client';
import './style.css';

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;
const TABS = [
  { id: 'friends', label: 'Friends' },
  { id: 'incoming', label: 'Incoming' },
  { id: 'outgoing', label: 'Outgoing' },
];

function personName(person) {
  return person.username ?? person.user?.username ?? person.sender?.username ?? 'Unknown user';
}

function PersonRow({ person, children }) {
  const username = personName(person);
  return (
    <li className="friends-row">
      <span className="friends-avatar" aria-hidden="true">{username.slice(0, 1).toUpperCase()}</span>
      <span className="friends-username">{username}</span>
      {children && <div className="friends-row-actions">{children}</div>}
    </li>
  );
}

export default function Friends() {
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('friends');
  const [username, setUsername] = useState('');
  const [searchUsername, setSearchUsername] = useState('');
  const [formError, setFormError] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const friendsKey = ['friends', user?.id];

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchUsername(username.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [username]);

  useEffect(() => {
    if (!formMessage) return undefined;
    const timer = window.setTimeout(() => setFormMessage(''), 2000);
    return () => window.clearTimeout(timer);
  }, [formMessage]);

  const friendsQuery = useQuery({
    queryKey: friendsKey,
    queryFn: () => apiRequest('/friends'),
    enabled: Boolean(user),
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
  });

  const suggestionsQuery = useQuery({
    queryKey: ['user-suggestions', user?.id, searchUsername.toLowerCase()],
    queryFn: () => apiRequest(
      `/users?q=${encodeURIComponent(searchUsername)}&prefix=true&per_page=50`,
    ),
    enabled: Boolean(user && searchUsername),
    staleTime: 30_000,
  });

  const suggestionsQuery = useQuery({
    queryKey: ['user-suggestions', user?.id, searchUsername.toLowerCase()],
    queryFn: () => apiRequest(
      `/users?q=${encodeURIComponent(searchUsername)}&prefix=true&per_page=50`,
    ),
    enabled: Boolean(user && searchUsername),
    staleTime: 30_000,
  });

  const addFriend = useMutation({
    mutationFn: (nextUsername) => apiRequest('/friends', {
      method: 'POST',
      body: { username: nextUsername },
    }),
    onSuccess: () => {
      setUsername('');
      setFormError('');
      setFormMessage('Friend request sent.');
      queryClient.invalidateQueries({ queryKey: friendsKey });
    },
    onError: (error) => {
      setFormMessage('');
      setFormError(error.message);
    },
  });

  const requestAction = useMutation({
    mutationFn: ({ id, status }) => apiRequest(`/friend_requests/${id}`, {
      method: status ? 'PATCH' : 'DELETE',
      ...(status && { body: { status } }),
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: friendsKey }),
  });

  const removeFriend = useMutation({
    mutationFn: (id) => apiRequest(`/friends/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: friendsKey }),
  });

  function submitUsername(event) {
    event.preventDefault();
    const trimmedUsername = username.trim();
    setFormMessage('');
    if (!USERNAME_PATTERN.test(trimmedUsername)) {
      setFormError('Use 3–20 letters, numbers, or underscores.');
      return;
    }
    addFriend.mutate(trimmedUsername);
  }

  const data = friendsQuery.data ?? {};
  const lists = {
    friends: data.friends ?? [],
    incoming: data.incoming_requests ?? [],
    outgoing: data.outgoing_requests ?? [],
  };
  const activeList = lists[activeTab];
  const existingUserIds = new Set(
    [...lists.friends, ...lists.incoming, ...lists.outgoing]
      .map((entry) => entry.user?.id ?? entry.id)
      .filter((id) => id !== undefined),
  );
  const suggestions = (suggestionsQuery.data?.users ?? [])
    .filter((suggestion) => (
      !existingUserIds.has(suggestion.id) &&
      suggestion.username.toLowerCase() !== searchUsername.toLowerCase()
    ))
    .slice(0, 5);
  const showSuggestions = searchUsername.length > 0;

  return (
    <main className="friends-page">
      <header className="friends-heading">
        <div>
          <p className="friends-eyebrow">YOUR COMMUNITY</p>
          <h1>Friends</h1>
        </div>
        <p className="friends-total">{lists.friends.length} connected</p>
      </header>

      <form className="friends-add" onSubmit={submitUsername}>
        <label htmlFor="friend-username">Add by username</label>
        <div className="friends-add-controls">
          <input
            id="friend-username"
            name="username"
            autoComplete="off"
            placeholder="Enter a username"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              setFormError('');
              setFormMessage('');
            }}
            aria-autocomplete="list"
            aria-expanded={showSuggestions}
            aria-controls="friend-username-suggestions"
            aria-describedby={formError ? 'friends-form-error' : undefined}
          />
          <button type="submit" disabled={addFriend.isPending}>
            {addFriend.isPending ? 'Sending…' : 'Send request'}
          </button>
          {showSuggestions && (
            <div
              id="friend-username-suggestions"
              className="friends-suggestions"
              role="group"
              aria-label="Username suggestions"
            >
              {suggestionsQuery.isPending && <p role="status">Searching…</p>}
              {suggestionsQuery.isError && (
                <p className="friends-error" role="alert">{suggestionsQuery.error.message}</p>
              )}
              {!suggestionsQuery.isPending && !suggestionsQuery.isError && suggestions.length > 0 && (
                <ul>
                  {suggestions.map((suggestion) => (
                    <li key={suggestion.id}>
                      <button
                        type="button"
                        onClick={() => setUsername(suggestion.username)}
                      >
                        {suggestion.username}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="friends-feedback">
          {formError && <p id="friends-form-error" className="friends-error" role="alert">{formError}</p>}
          {formMessage && <p className="friends-success" role="status">{formMessage}</p>}
        </div>
      </form>

      <div className="friends-tabs" role="tablist" aria-label="Friend lists">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            id={`friends-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="friends-panel"
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}<span>{lists[tab.id].length}</span>
          </button>
        ))}
      </div>

      <section
        id="friends-panel"
        className="friends-list-panel"
        role="tabpanel"
        aria-labelledby={`friends-tab-${activeTab}`}
      >
        {friendsQuery.isPending && <p className="friends-message" role="status">Loading friends…</p>}
        {friendsQuery.isError && (
          <div className="friends-message" role="alert">
            <p>{friendsQuery.error.message}</p>
            <button type="button" onClick={() => friendsQuery.refetch()}>Try again</button>
          </div>
        )}
        {!friendsQuery.isPending && !friendsQuery.isError && activeList.length === 0 && (
          <p className="friends-message">
            {activeTab === 'friends' ? 'No friends yet. Send a request to get started.' : 'No requests here.'}
          </p>
        )}
        {!friendsQuery.isPending && !friendsQuery.isError && activeList.length > 0 && (
          <ul className="friends-list">
            {activeTab === 'friends' && lists.friends.map((friend) => (
              <PersonRow key={friend.id} person={friend}>
                <button
                  type="button"
                  className="friends-secondary-action"
                  disabled={removeFriend.isPending}
                  onClick={() => removeFriend.mutate(friend.id)}
                  aria-label={`Remove ${personName(friend)} from friends`}
                >Remove</button>
              </PersonRow>
            ))}
            {activeTab === 'incoming' && lists.incoming.map((request) => (
              <PersonRow key={request.id} person={request}>
                <button
                  type="button"
                  disabled={requestAction.isPending}
                  onClick={() => requestAction.mutate({ id: request.id, status: 'accepted' })}
                >Accept</button>
                <button
                  type="button"
                  className="friends-secondary-action"
                  disabled={requestAction.isPending}
                  onClick={() => requestAction.mutate({ id: request.id, status: 'rejected' })}
                >Decline</button>
              </PersonRow>
            ))}
            {activeTab === 'outgoing' && lists.outgoing.map((request) => (
              <PersonRow key={request.id} person={request}>
                <button
                  type="button"
                  className="friends-secondary-action"
                  disabled={requestAction.isPending}
                  onClick={() => requestAction.mutate({ id: request.id })}
                >Cancel</button>
              </PersonRow>
            ))}
          </ul>
        )}
        {requestAction.isError && <p className="friends-error" role="alert">{requestAction.error.message}</p>}
        {removeFriend.isError && <p className="friends-error" role="alert">{removeFriend.error.message}</p>}
      </section>
    </main>
  );
}