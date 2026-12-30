# PetChannel

Connect to `/cable` using the existing `_tamagotchi_session` cookie. The shared
Action Cable connection identifies `current_user` from the session and rejects
anonymous clients. No user ID or token should be supplied by the frontend.

Subscribe with `{ channel: "PetChannel" }` to the current user's first pet.
An optional `pet_id` must belong to that same user. Missing pets, foreign pets,
and anonymous subscriptions are rejected. Unsubscribing stops the stream.

Pet creation and saved updates broadcast after the database transaction commits:

```json
{
  "type": "pet.updated",
  "pet": {
    "id": 1,
    "name": "Mochi",
    "species": "cat-1",
    "owner_id": 3,
    "health": 100,
    "hunger": 90,
    "energy": 70,
    "created_at": "2026-12-17T12:00:00.000Z",
    "cooldowns": { "feed": 30, "play": 0, "clean": 0 }
  }
}
```

The pet payload matches `GET /api/pet` and care-action responses. Cooldowns are
seconds remaining at serialization time, as with HTTP. Failed validations,
cooldown rejections, and rolled back saves emit nothing. Read-only decay is
calculated on demand and does not broadcast; persisted decay does. This channel
does not add a periodic stat-decay job or actions that modify the pet.

Frontend integration: reuse the shared cookie-authenticated cable consumer,
subscribe after the user has a pet, and fetch `GET /api/pet` on subscription
confirmation/reconnection to recover changes missed offline. Handle
`pet.updated` by applying the existing cooldown conversion and updating the pet
query cache. The existing frontend HTTP flow is unchanged by this backend task.
