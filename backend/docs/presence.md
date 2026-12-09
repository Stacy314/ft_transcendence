# Online/offline presence

Each authenticated Action Cable connection creates its own `presence_connections`
row. The first connection marks the user online. Closing a tab removes only its
row; the user goes offline after their last connection closes. Registration,
renewal and removal lock the user row so separate Rails workers cannot race the
connection count. Anonymous connections are rejected before creating presence.
The account used comes exclusively from the cookie session.

Each row expires two minutes after its last client heartbeat. `PresenceChannel`
accepts `heartbeat` without any client user ID. The frontend calls it every
30 seconds. A suspended browser or lost network can therefore become offline
even when the server has not yet noticed the dead socket. A later heartbeat
restores presence. ExpirePresenceJob runs every minute, so crash recovery can
take up to approximately three minutes after the last heartbeat.

## Runtime

Run migrations with `bin/rails db:prepare`. Production needs Solid Queue's
recurring scheduler for expiry broadcasts. Docker Compose now sets
`SOLID_QUEUE_IN_PUMA=true`, using the existing Puma plugin and queue database.
After deploying this change, rebuild/recreate the backend container. For a
development server outside Docker, run `bin/rails runner
'ExpirePresenceJob.perform_now'` to sweep expired rows manually. No Redis is
required. All browser clients using authenticated sockets must send heartbeats.

## Frontend protocol

Subscribe to `{ channel: "PresenceChannel" }` on `/cable`. After subscription
confirmation, perform `snapshot` to get the initial user statuses. This ordering
ensures that the live stream exists before reading the initial snapshot.

```json
{
  "type": "presence.snapshot",
  "users": [{ "user_id": 42, "online": true, "version": 1 }]
}
```

Transitions are broadcast only after the database transaction commits:

```json
{ "type": "presence.changed", "user_id": 42, "online": false, "version": 2 }
```

Versions increase per user whenever online/offline changes. Ignore older
versions so delayed snapshots and broadcasts cannot overwrite newer states.
Snapshots and events expose IDs and presence only, never email addresses.
All signed-in users can observe presence; there is no friends-only visibility
policy in this implementation. The client clears statuses on disconnection
until a new snapshot arrives, displaying "Status unavailable" rather than
incorrectly claiming another user is offline.

AuthBootstrap keeps the connection alive across routes for the current account.
Chat reuses that consumer; rebuilding chat subscriptions does not briefly mark
the user offline. Logout, account changes and component cleanup release the
consumer. The presence store is cleared when switching users.

Online/offline fields are server-managed. Signup and profile parameters do not
permit `online` or `presence_version`.
