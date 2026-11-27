# Apex Runner (RGM) — Firestore Security Specification

## 1. Data Invariants
1. **Runner Profiles (`/users/{userId}`)**:
   - Strictly owner-only `get`, zero `list`. Contains no email/phone/address PII.
   - `uid == userId` immutable. `matchesPlayed`, `matchesWon`, `bestDistance` cannot decrease; `todayDistance` may only increase for the same `todayDateKey` or reset cleanly when advancing `todayDateKey`.
   - `photoUrl` must be empty or a bounded `https://` URL (`<= 512` chars).
2. **Global Lobby Chat (`/chatMessages/{messageId}`)**:
   - Signed-in users only (`isSignedIn()`), bounded `list` queries (`limit <= 60`).
   - Verified writers only (`isVerifiedUser()`), `incoming().uid == request.auth.uid`, `messageId` matches `^[a-zA-Z0-9_\-]+$`, `text` `1..240` chars, `createdAt == request.time`.
   - Immutable after creation (`allow update: if false`), author-only delete (`existing().uid == request.auth.uid`).
3. **Today's Distance Leaderboard (`/dailyLeaderboard/{entryId}`)**:
   - Keyed strictly as `{dayKey}_{uid}` (`entryId == incoming().dayKey + '_' + request.auth.uid`).
   - Signed-in `get` / `list` (`limit <= 50`), zero PII.
   - Only the owning verified user may create or update their daily score row; for same `dayKey`, `todayDistance >= existing().todayDistance` and `bestDistance >= existing().bestDistance`.
4. **4v4 Squad Rooms (`/squadMatches/{matchId}` & `/members/{memberId}`)**:
   - Terminal State Locking: once `status == 'finished'`, room updates and member writes are denied via `get()` Master Gate.
   - `memberId == request.auth.uid` on create/update; `distance` monotonic non-decreasing; `updatedAt == request.time`.
5. **1v1 Friend Invite Rooms (`/rooms/{roomCode}`)**:
   - `roomCode` strictly validated as 6 uppercase alphanumeric characters (`^[A-Z0-9]{6}$`).
   - Signed-in `get` and bounded `list` (`limit <= 30`, evaluating `resource.data.status`).
   - Create requires verified user, `hostUid == request.auth.uid`, `status == 'waiting'`, empty guest slot, `createdAt == request.time`, `updatedAt == request.time`.
   - Action-based updates strictly locked once `status` is `'started'` or `'expired'`:
     - Guest Join: only a non-host verified user may claim the empty guest slot and transition `'waiting' -> 'ready'` modifying only guest fields, `status`, and `updatedAt`.
     - Match Start: only `hostUid` or `guestUid` may transition `'ready' -> 'started'`.
     - Cancel / Expire: only `hostUid` (or any verified user after 180s TTL) may transition `'waiting' -> 'expired'`.
   - `allow delete: if false`.

## 2. Adversarial Payloads Blocked ("Dirty Dozen")
1. Unauthenticated read or write to `/chatMessages/{id}` or `/rooms/{roomCode}` -> **DENIED**.
2. Shadow field injection (`{ ..., isAdmin: true }`) on `/users`, `/chatMessages`, `/dailyLeaderboard`, `/squadMatches`, or `/rooms` -> **DENIED** via `keys().hasOnly(...)`.
3. Spoofing another user's `uid` in `/chatMessages`, `/dailyLeaderboard`, or `/rooms/{roomCode}` (`hostUid` / `guestUid`) -> **DENIED**.
4. Editing someone else's or even your own chat message after posting -> **DENIED** (`allow update: if false`).
5. Deleting another user's chat message -> **DENIED**.
6. Writing a `/dailyLeaderboard/{entryId}` whose doc ID does not match `{dayKey}_{request.auth.uid}` -> **DENIED**.
7. Decreasing `todayDistance` or `bestDistance` on `/dailyLeaderboard` -> **DENIED**.
8. Injecting `javascript:` or oversized (`> 512` chars) strings into `photoUrl` / `senderPhotoUrl` / `hostPhotoUrl` / `guestPhotoUrl` -> **DENIED**.
9. Oversized chat messages (`> 240` chars) or invalid room codes (`"abc"`, `"RGM!@#"`) -> **DENIED**.
10. Host attempting to join their own `/rooms/{roomCode}` or overwriting an already-claimed `guestUid` -> **DENIED**.
11. Modifying a terminal `/rooms/{roomCode}` (`status == 'started'` or `'expired'`) -> **DENIED**.
12. Spoofing `createdAt` or `updatedAt` timestamps instead of `request.time` -> **DENIED**.
