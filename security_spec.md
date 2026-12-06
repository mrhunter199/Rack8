# Security Specification — Rack8 (8-Ball Pool Tracker)

## 1. Data Invariants
1. **Room Isolation & Hidden PIN**: Listing `/rooms` is strictly denied (`allow list: if false`). The root `/rooms/{roomId}` document never stores `pin` and is immutable after creation (`allow update, delete: if false`). The 4-digit PIN is written atomically at room creation time to `/rooms/{roomId}/secrets/config`, which enforces `allow read, update, delete: if false` so clients cannot read or alter the PIN.
2. **Atomic Room Creation**: Creating `/rooms/{roomId}` requires `existsAfter(/rooms/{roomId}/secrets/config)` and creating `/rooms/{roomId}/secrets/config` requires `!exists(/rooms/{roomId})` and `existsAfter(/rooms/{roomId})` with matching `ownerUid == request.auth.uid`.
3. **Session-Based PIN Verification**: Clients verify their PIN by creating/updating their own private `/rooms/{roomId}/sessions/{uid}` document (strictly scoped to `request.auth.uid == uid`, `allow list: if false`). All mutations on `players` and `matches` enforce `hasValidSessionPin(roomId)` server-side against `secrets/config`, without ever exposing the PIN on public player/match documents.
4. **No Hard Deletes on Room Data**: `rooms/{roomId}`, `players/{playerId}`, and `matches/{matchId}` all enforce `allow delete: if false`. Matches are strictly soft-deleted (`isDeleted: true`) to preserve history integrity and `stats/global` accounting.
5. **Bounded Queries & Strict Schema Validation**: `players` list queries require `roomId == roomId` and `request.query.limit <= 150`; `matches` list queries require `roomId == roomId` and `request.query.limit <= 500`. All IDs block reserved prototype keys (`__proto__`, `constructor`, `prototype`). `players/{playerId}` permits optional `avatar` (`string`, `size() <= 8`). All `createdAt` and `updatedAt` fields enforce `== request.time` (`serverTimestamp()`), and `playedAt` is bounded between `1` and `4102444800000`.
6. **Global Aggregated Stats (`stats/global`)**: Contains strictly aggregate counters (`totalMatches`, `solidsWins`, `stripesWins`, `updatedAt`) with `totalMatches == solidsWins + stripesWins` and strictly atomic `±1` or zero-sum color-flip transitions (`allow list, delete: if false`).

## 2. Adversarial Attack Payloads (Must Return PERMISSION_DENIED)
1. **Room Enumeration**: `list /rooms` -> DENIED (`allow list: if false`).
2. **Spectator PIN Scraping**: `get /rooms/KASSEL-8/secrets/config` -> DENIED (`allow read: if false`).
3. **Secret PIN Overwrite**: `update /rooms/KASSEL-8/secrets/config` -> DENIED (`allow update: if false`).
4. **Orphan Secret Creation**: `create /rooms/EXISTING/secrets/config` after room already exists -> DENIED (`!roomExists(roomId)`).
5. **PIN-less Room Creation**: `create /rooms/NEWROOM` without atomic `secrets/config` in batch -> DENIED (`existsAfter(secrets/config)`).
6. **Wrong PIN Session Unlock**: `create /rooms/KASSEL-8/sessions/{uid}` with wrong `pin` -> DENIED (`roomPinMatches`).
7. **Cross-UID Session Hijack**: `get/create /rooms/KASSEL-8/sessions/{otherUid}` -> DENIED (`request.auth.uid == uid`).
8. **Unauthorized Player/Match Mutation**: `create/update` on `players` or `matches` without a verified `sessions/{uid}` -> DENIED (`hasValidSessionPin`).
9. **Hard Delete of Player or Match**: `delete /rooms/KASSEL-8/players/p1` or `matches/m1` -> DENIED (`allow delete: if false`).
10. **Unbounded Collection Dump**: `list /rooms/KASSEL-8/matches` without `limit(<= 500)` -> DENIED (`request.query.limit <= 500`).
11. **Oversized/Invalid Avatar or Shadow Fields**: `avatar` > 8 chars, non-string `avatar`, or extra field like `isAdmin: true` -> DENIED (`hasOnly` + `isValidPlayer`).
12. **Self-Match, Out-of-Bounds Balls Left, or Far-Future Timestamp**: `winnerId == loserId`, `loserBallsLeft: 8`, or `playedAt > 4102444800000` -> DENIED (`isValidMatch`).
