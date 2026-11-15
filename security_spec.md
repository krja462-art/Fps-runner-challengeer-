# King of the Sector — Firestore Security Specification

## 1. Data Invariants
1. **Sector State (`/sectors/{sectorId}`)**:
   - `sectorId` matches document ID (`^[a-zA-Z0-9_\-]+$`, `<= 64`).
   - `dayKey` matches `YYYY-MM-DD`, advancing monotonically on UTC midnight resets.
   - A player can claim the crown on the same day only if `incoming().highScore > existing().kingScore` and `incoming().kingUid == request.auth.uid`.
   - When advancing to a new `dayKey > existing().dayKey`, if yesterday had a winner (`existing().kingUid != '' && existing().kingScore > 0`), `/sectors/{sectorId}/archives/{existing().dayKey}` MUST be atomically created (`existsAfter(...)`).
2. **Sector Runs (`/sectors/{sectorId}/runs/{runId}`)**:
   - `runId` must equal `request.auth.uid + '_' + dayKey`.
   - `uid` is immutable and equals `request.auth.uid`.
   - `highScore` cannot decrease on update (`incoming().highScore >= existing().highScore`).
3. **Sector Archives (`/sectors/{sectorId}/archives/{dayKey}`)**:
   - Can only be created during a valid daily reset matching the prior day's actual `sectors/{sectorId}` king (`winnerUid`, `highScore`), with `jackpotCoins == 5000`, `badgeId == 'cyber_crown'`, and `jackpotClaimed == false`.
   - Terminal State Lock: only `winnerUid` may flip `jackpotClaimed` from `false` to `true` once (`affectedKeys().hasOnly(['jackpotClaimed', 'claimedAt'])`). Subsequent updates are denied.
4. **Runner Profiles (`/users/{userId}`)**:
   - Private owner-only `get`, zero `list`. Contains no PII (no email/phone/address).
   - `crownsWon`, `jackpotCoinsEarned`, and `badges` can only increment (`+1 crown`, `+5000 coins`) when paired atomically (`get` + `getAfter`) with an unclaimed `SectorArchive` won by `request.auth.uid`.

## 2. Adversarial Payloads Blocked ("Dirty Dozen")
1. Unauthenticated write to `/sectors/cyber_downtown` -> **DENIED**.
2. Shadow field injection (`{ ..., isAdmin: true }`) on any collection -> **DENIED** via `keys().hasOnly(...)`.
3. Submitting a lower `kingScore` than current `existing().kingScore` on same `dayKey` -> **DENIED**.
4. Spoofing `uid` / `kingUid` of another player -> **DENIED**.
5. Resetting `sectors/cyber_downtown` for a new day without archiving the previous winner -> **DENIED** via `existsAfter`.
6. Creating a fake `/archives/{dayKey}` naming yourself winner with `jackpotCoins: 999999` -> **DENIED** via `get()` check against current `sector` doc and `jackpotCoins == 5000`.
7. Claiming another user's `/archives/{dayKey}` jackpot -> **DENIED**.
8. Double-claiming an already claimed `/archives/{dayKey}` (`jackpotClaimed == true`) -> **DENIED**.
9. Modifying `users/{otherUid}` or listing `/users` -> **DENIED**.
10. Self-awarding `crownsWon` or `jackpotCoinsEarned` on `/users/{uid}` without an atomic archive claim -> **DENIED** via `getAfter(...)`.
11. Injecting oversized strings (`playerName` > 24 chars or `sectorId` > 64 chars) -> **DENIED**.
12. Spoofing `timestamp` / `updatedAt` / `claimedAt` instead of `request.time` -> **DENIED**.
