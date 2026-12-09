# Chat backend

Chat is text-only. Every signed-in user can use Global or start a private
conversation with another user. Private conversations have exactly two users;
there is one conversation per pair. Groups, editing, deletion, user search,
read receipts and persisted unread counts are outside this task.

## HTTP API

All endpoints require the existing session cookie. POST requests also require
the token from `GET /api/csrf` in `X-CSRF-Token`.

| Request | Body / query | Response |
| --- | --- | --- |
| GET /api/conversations | optional `before_id` | `{ conversations: [...], next_before_id }` |
| POST /api/conversations | `{ conversation: { user_id: 42 } }` | `200 { conversation }` (creates or reuses the pair) |
| GET /api/conversations/:id/messages | optional `before_id` | `{ messages: [...], next_before_id }` |
| POST /api/conversations/:id/messages | `{ message: { text: "Hello" } }` | `201 { message }` |

The conversation list includes Global, which is created lazily on the first
list request. Conversation objects contain `id`, `type` (`global` or `private`),
and `participant_ids` (empty for Global). Conversation IDs are database IDs,
not the frontend's temporary `global` / `dm-*` strings.

Conversations are returned newest ID first, 30 per page. Message history returns
the newest 50 messages in ascending ID order for display. Pass `next_before_id`
as `before_id` to fetch the next older page; null means there are no more.
Messages contain `id`, `threadId`, `senderId`, `text`, and `time` (Unix
milliseconds). `senderId` is the actual user ID; compare it with the current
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
`useChat` is not wired to this backend yet, so the existing UI remains local
until the frontend integration is added.
