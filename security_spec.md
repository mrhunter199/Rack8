# Security Specification — Rack8 (8-Ball Pool Tracker)

## 1. Data Invariants
1. **Room Isolation & Hidden PIN**: Listing `/rooms` is strictly denied (`allow list: if false`). The root `/rooms/{roomId}` document never stores `pin`. Instead, the 4-digit PIN is written atomically at room creation time to `/rooms/{roomId}/secrets/config`, which enforces `allow read, update, delete: if false` so spectators cannot read or alter the PIN.
2. **Atomic Room Creation**: Creating `/rooms/{roomId}` requires `existsAfter(/rooms/{roomId}/secrets/config)` and creating `/rooms/{roomId}/secrets/config` requires `!exists(/rooms/{roomId})` and `existsAfter(/rooms/{roomId})` with matching `ownerUid == request.auth.uid`.
3. **PIN-Protected Mutations**: Creating, editing, or deleting players or matches inside `/rooms/{roomId}` requires `request.auth != null` AND `request.resource.data.pin == get(/databases/$(database)/documents/rooms/$(roomId)/secrets/config).data.pin` (or a verified `/sessions/{uid}` for hard deletes).
4. **Optional Player Avatar Bounds**: `players/{playerId}` permits optional `avatar` (`string`, `size() <= 8`) on both create and update.
5. **Strict Server Timestamps & Offline Compatibility**: All `createdAt` and `updatedAt` fields enforce `== request.time` (client uses `serverTimestamp()`), while chronological match ordering uses numeric `playedAt`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Room Enumeration**: `list /rooms` -> DENIED.
2. **Spectator PIN Scraping**: `get /rooms/KASSEL-8/secrets/config` -> DENIED (`allow read: if false`).
3. **Secret PIN Overwrite**: `update /rooms/KASSEL-8/secrets/config` -> DENIED (`allow update: if false`).
4. **Orphan Secret Creation**: `create /rooms/EXISTING/secrets/config` after room already exists -> DENIED (`!exists(room)`).
5. **PIN-less Room Creation**: `create /rooms/NEWROOM` without atomic `secrets/config` in batch -> DENIED (`existsAfter(secrets/config)`).
6. **Wrong PIN Session Unlock**: `create /rooms/KASSEL-8/sessions/{uid}` with `pin: "0000"` -> DENIED.
7. **Wrong PIN Match Create/Edit/Soft-Delete**: `create/update /rooms/KASSEL-8/matches/m1` with `pin: "9999"` -> DENIED.
8. **Oversized Avatar Payload**: `create/update /rooms/KASSEL-8/players/p1` with `avatar: "123456789"` (9 chars > 8) -> DENIED.
9. **Non-String Avatar**: `update /rooms/KASSEL-8/players/p1` with `avatar: 123` -> DENIED.
10. **Shadow Field Injection**: `create /rooms/KASSEL-8/players/p2` with `isAdmin: true` -> DENIED.
11. **Self-Match Integrity Violation**: `create /rooms/KASSEL-8/matches/m3` where `winnerId == loserId` -> DENIED.
12. **Out-of-Bounds Balls Left**: `create /rooms/KASSEL-8/matches/m4` with `loserBallsLeft: 8` -> DENIED.
