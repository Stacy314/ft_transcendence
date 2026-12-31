import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/useMe';
import { apiRequest } from '../../api/client';
import Avatar from '../../components/ui/Avatar.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import FormError from '../../components/ui/FormError.jsx';
import Input from '../../components/ui/Input.jsx';
import Panel from '../../components/ui/Panel.jsx';
import './style.css';

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;
const TABS = [
  { id: 'friends', label: 'friends.title' },
  { id: 'incoming', label: 'friends.tabs.incoming' },
  { id: 'outgoing', label: 'friends.tabs.outgoing' },
];

function personName(person, t) {
  return person.username ?? person.user?.username ?? person.sender?.username ?? t('chat.unknownUser');
}

function PersonRow({ person, children }) {
  const { t } = useTranslation();
  const username = personName(person, t);
  return (
    <li className="friends-row">
      <Avatar size="list" fallback={username.slice(0, 1).toUpperCase()} />
      <span className="friends-username">{username}</span>
      {children && <div className="friends-row-actions">{children}</div>}
    </li>
  );
}

export default function Friends() {
  const { t } = useTranslation();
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

  const addFriend = useMutation({
    mutationFn: (nextUsername) => apiRequest('/friends', {
      method: 'POST',
      body: { username: nextUsername },
    }),
    onSuccess: () => {
      setUsername('');
      setFormError('');
      setFormMessage('friends.sent');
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

  function navigateTabs(event) {
    const current = TABS.findIndex((tab) => tab.id === activeTab);
    const last = TABS.length - 1;
    const next = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActiveTab(TABS[next].id);
    event.currentTarget.querySelectorAll('[role="tab"]')[next].focus();
  }

  function submitUsername(event) {
    event.preventDefault();
    const trimmedUsername = username.trim();
    setFormMessage('');
    if (!USERNAME_PATTERN.test(trimmedUsername)) {
      setFormError({ key: 'profile.validation.usernameFormat' });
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
    <Panel as="main" variant="community" className="friends-page">
      <header className="friends-heading">
        <div>
          <p className="friends-eyebrow">{t('friends.community')}</p>
          <h1>{t('friends.title')}</h1>
        </div>
        <p className="friends-total">{t('friends.connected', { count: lists.friends.length })}</p>
      </header>

      <Panel as="form" variant="tray" className="friends-add" onSubmit={submitUsername}>
        <label htmlFor="friend-username">{t('friends.addByUsername')}</label>
        <div className="friends-add-controls">
          <Input
            variant="compact"
            className="flex-1"
            aria-invalid={Boolean(formError)}
            id="friend-username"
            name="username"
            autoComplete="off"
            placeholder={t('friends.placeholder')}
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              setFormError('');
              setFormMessage('');
            }}
            aria-autocomplete="list"
            aria-controls={showSuggestions ? 'friend-username-suggestions' : undefined}
            aria-describedby={formError ? 'friends-form-error' : undefined}
          />
          <Button variant="compact" type="submit" busy={addFriend.isPending}>
            {addFriend.isPending ? t('friends.sending') : t('friends.send')}
          </Button>
          {showSuggestions && (
            <div
              id="friend-username-suggestions"
              className="friends-suggestions"
              role="group"
              aria-label={t('friends.suggestions')}
            >
              {suggestionsQuery.isPending && <p role="status">{t('chat.searching')}</p>}
              {suggestionsQuery.isError && (
                <FormError variant="inline">{suggestionsQuery.error.message}</FormError>
              )}
              {!suggestionsQuery.isPending && !suggestionsQuery.isError && suggestions.length > 0 && (
                <ul>
                  {suggestions.map((suggestion) => (
                    <li key={suggestion.id}>
                      <Button
                        variant="option"
                        onClick={() => setUsername(suggestion.username)}
                      >
                        {suggestion.username}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="friends-feedback">
          {formError && (
            <FormError variant="inline" id="friends-form-error">
              {formError.key ? t(formError.key) : formError}
            </FormError>
          )}
          {formMessage && <p className="friends-success" role="status">{t(formMessage)}</p>}
        </div>
      </Panel>

      <div
        className="friends-tabs"
        role="tablist"
        aria-label={t('friends.lists')}
        onKeyDown={navigateTabs}
      >
        {TABS.map((tab) => (
          <Button
            key={tab.id}
            id={`friends-tab-${tab.id}`}
            variant="filter"
            role="tab"
            tabIndex={activeTab === tab.id ? 0 : -1}
            aria-selected={activeTab === tab.id}
            aria-controls="friends-panel"
            onClick={() => setActiveTab(tab.id)}
          >
            {t(tab.label)}<Badge>{lists[tab.id].length}</Badge>
          </Button>
        ))}
      </div>

      <Panel
        as="section"
        variant="well"
        tabIndex={0}
        id="friends-panel"
        className="friends-list-panel"
        role="tabpanel"
        aria-labelledby={`friends-tab-${activeTab}`}
      >
        {friendsQuery.isPending && <p className="friends-message" role="status">{t('friends.loading')}</p>}
        {friendsQuery.isError && (
          <div className="friends-message" role="alert">
            <p>{friendsQuery.error.message}</p>
            <Button variant="compact" busy={friendsQuery.isFetching} onClick={() => friendsQuery.refetch()}>{t('common.tryAgain')}</Button>
          </div>
        )}
        {!friendsQuery.isPending && !friendsQuery.isError && activeList.length === 0 && (
          <p className="friends-message">
            {activeTab === 'friends' ? t('friends.empty') : t('friends.noRequests')}
          </p>
        )}
        {!friendsQuery.isPending && !friendsQuery.isError && activeList.length > 0 && (
          <ul className="friends-list">
            {activeTab === 'friends' && lists.friends.map((friend) => (
              <PersonRow key={friend.id} person={friend}>
                <Button
                  variant="quiet"
                  disabled={removeFriend.isPending}
                  onClick={() => removeFriend.mutate(friend.id)}
                  aria-label={t('friends.removeLabel', { username: personName(friend, t) })}
                >{t('friends.remove')}</Button>
              </PersonRow>
            ))}
            {activeTab === 'incoming' && lists.incoming.map((request) => (
              <PersonRow key={request.id} person={request}>
                <Button
                  variant="compact"
                  disabled={requestAction.isPending}
                  onClick={() => requestAction.mutate({ id: request.id, status: 'accepted' })}
                >{t('friends.accept')}</Button>
                <Button
                  variant="quiet"
                  disabled={requestAction.isPending}
                  onClick={() => requestAction.mutate({ id: request.id, status: 'rejected' })}
                >{t('friends.decline')}</Button>
              </PersonRow>
            ))}
            {activeTab === 'outgoing' && lists.outgoing.map((request) => (
              <PersonRow key={request.id} person={request}>
                <Button
                  variant="quiet"
                  disabled={requestAction.isPending}
                  onClick={() => requestAction.mutate({ id: request.id })}
                >{t('friends.cancel')}</Button>
              </PersonRow>
            ))}
          </ul>
        )}
        {requestAction.isError && <FormError variant="inline">{requestAction.error.message}</FormError>}
        {removeFriend.isError && <FormError variant="inline">{removeFriend.error.message}</FormError>}
      </Panel>
    </Panel>
  );
}
