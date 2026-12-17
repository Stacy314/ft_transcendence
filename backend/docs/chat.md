# Chat backend

Chat is text-only. Every signed-in user can use Global or start a private
conversation with another user. Private conversations have exactly two users;
there is one conversation per pair. Groups, editing, deletion,
read receipts and persisted unread counts are outside this task.

Global retains only its latest 50 messages. Each new Global message deletes
older rows in the same transaction, with a conversation lock for concurrent
senders. Existing oversized Global history is trimmed on the next send.
Open chat windows also retain only the latest 50 Global messages. Private
conversations keep their full history and support older-page loading.

## HTTP API

All endpoints require the existing session cookie. POST requests also require
the token from `GET /api/csrf` in `X-CSRF-Token`.

| Request | Body / query | Response |
| --- | --- | --- |
| GET /api/conversations | optional `before_id` | `{ conversations: [...], next_before_id }` |
| POST /api/conversations | `{ conversation: { user_id: 42 } }` | `200 { conversation }` (creates or reuses the pair) |
| GET /api/conversations/:id/messages | optional `before_id` | `{ messages: [...], next_before_id }` |
| POST /api/conversations/:id/messages | `{ message: { text: "Hello" } }` | `201 { message }` |

Chat user search uses the shared `GET /api/users?q=...` endpoint. Chat displays
the first page of up to 30 matches and uses each user's `id` and `username`.

The conversation list includes Global, which is created lazily on the first
list request. Conversation objects contain `id`, `type` (`global` or `private`),
and `participant_ids` (empty for Global). Conversation IDs are database IDs,
not the frontend's temporary `global` / `dm-*` strings.

Conversations are returned newest ID first, 30 per page. Message history returns
the newest 50 messages in ascending ID order for display. Pass `next_before_id`
as `before_id` to fetch the next older page; null means there are no more.
Messages contain `id`, `threadId`, `senderId`, `text`, `time` (Unix
milliseconds), and `sender: { id, username }`. Conversations also include
`participants: [{ id, username }]`; neither response exposes email addresses. `senderId` is the actual user ID; compare it with the current
account's ID instead of the temporary frontend `self` value. Message text is
trimmed, must be nonblank, and is limited to 2,000 characters.

Private history and writes return 404 for nonparticipants. Sender IDs and
conversation IDs supplied inside the message body are ignored. Errors use the
existing `errors: { field: [...] }` / `errors: { base: [...] }` format.

## Action Cable

The socket URL is `/cable`. The browser must send the same cookie as the HTTP
API; a client-supplied user ID is never used for authentication. Standard
Action Cable origin checks stay enabled. Keep Host/Origin consistent through
the proxy and explicitly configure trusted origins if deploying a separate
frontend origin.

Subscribe with `{ channel: "ChatChannel", conversation_id: 123 }`. The server
checks access before opening a stream. Receive events in this format:

```json
{
  "type": "message.created",
  "message": {
    "id": 456,
    "threadId": 123,
    "senderId": 42,
    "text": "Hello",
    "time": 1796832000000
  }
}
```

Send messages through HTTP, not `perform` on the channel. The server broadcasts
only after the message transaction commits. The sender also receives the event;
deduplicate by message ID when combining it with the POST response.

Subscribe before loading history, buffer incoming events during the request,
then merge/deduplicate by ID. On reconnection, reload saved history: broadcasts
are live notifications, not a durable delivery queue. Production uses the
configured Solid Cable database, which must be prepared with `db:prepare`.

The frontend must disconnect its consumer on logout or account changes, and
reconnect after login. Connection authentication happens during the handshake;
this task does not add server-side session revocation for existing sockets.
The frontend `useChat` hook now loads conversations and history, saves messages
through HTTP, and subscribes using `@rails/actioncable`. It merges history,
POST responses and broadcasts by message ID. Reconnecting reloads missed
messages. The UI offers older history pages and preserves failed drafts.
Conversation discovery runs every 15 seconds to find newly opened private
conversations. Read flags are local to the current page; online status is
unavailable until the separate presence feature supplies it.
