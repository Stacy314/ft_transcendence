import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/useMe';
import { api, getApiError } from '../../services/api';
import './style.css';

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;
const TABS = [
  { id: 'friends', label: 'Friends' },
  { id: 'incoming', label: 'Incoming' },
  { id: 'outgoing', label: 'Outgoing' },
];

function errorMessage(error) {
  const { fields, message } = getApiError(error);
  return Object.values(fields).flat().join(' ') || message;
}

function personName(person) {
  return person.username ?? person.user?.username ?? person.sender?.username ?? person.recipient?.username ?? 'Unknown user';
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
  const [formError, setFormError] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const friendsKey = ['friends', user?.id];

  const friendsQuery = useQuery({
    queryKey: friendsKey,
    queryFn: async ({ signal }) => (await api.get('/friends', { signal })).data,
    retry: false,
    enabled: Boolean(user),
  });

  const addFriend = useMutation({
    mutationFn: (username) => api.post('/friends', { username }),
    onSuccess: () => {
      setUsername('');
      setFormError('');
      setFormMessage('Friend request sent.');
      queryClient.invalidateQueries({ queryKey: friendsKey });
    },
    onError: (error) => {
      setFormMessage('');
      setFormError(errorMessage(error));
    },
  });

  const requestAction = useMutation({
    mutationFn: ({ id, status }) => status
      ? api.patch(`/friend_requests/${id}`, { status })
      : api.delete(`/friend_requests/${id}`),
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
            disabled={addFriend.isPending || !friendsQuery.isSuccess}
            autoComplete="off"
            placeholder="Enter a username"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              setFormError('');
              setFormMessage('');
            }}
            aria-describedby={formError ? 'friends-form-error' : undefined}
          />
          <button type="submit" disabled={addFriend.isPending || !friendsQuery.isSuccess}>
            {addFriend.isPending ? 'Sending…' : 'Send request'}
          </button>
        </div>
        {formError && <p id="friends-form-error" className="friends-error" role="alert">{formError}</p>}
        {formMessage && <p className="friends-success" role="status">{formMessage}</p>}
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
            <p>{friendsQuery.error.response?.status === 404
              ? 'The friends feature is not available on this server yet.'
              : errorMessage(friendsQuery.error)}</p>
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
              <PersonRow key={friend.id ?? personName(friend)} person={friend} />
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
        {requestAction.isError && <p className="friends-error" role="alert">{errorMessage(requestAction.error)}</p>}
      </section>
    </main>
  );
}
