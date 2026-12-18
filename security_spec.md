# FoodLoop Security Specification

## 1. Data Invariants
1. PII (`email`, `phone`, `address`) is isolated in `/users/{userId}/private/info`, readable and writable only by `isOwner(userId)` or `isAdmin()`.
2. Users cannot self-assign `role: 'admin'`, `verified: true`, or inflate `points` on creation or self-update; admin verification and suspension require `isAdmin()`.
3. Donations are owned by `donorUid == request.auth.uid`; once a donation reaches a terminal state (`Delivery Verified`, `Cancelled`, `Expired`), only `isAdmin()` may alter it.
4. Food requests may only be read (`get`/`list`) by the `requesterUid`, the target donation's `donorUid`, or `isAdmin()`. Anonymous requests mask `requesterDisplay` as `'Anonymous Neighbor'`.
5. Notifications, safety reports, and private contact documents enforce strict `resource.data` ownership filters on `allow list` so client queries cannot scrape unauthorized records.
6. All `create` and `update` timestamps enforce `request.time`.

## 2. The "Dirty Dozen" Payloads Blocked by Rules
1. Self-escalation to `admin` role in `/users/{uid}` -> `PERMISSION_DENIED`.
2. Self-verifying business/NGO account (`verified: true`) on `/users/{uid}` create -> `PERMISSION_DENIED`.
3. Shadow update injecting `isVerified: true` or `adminNotes` on `/donations/{id}` -> `PERMISSION_DENIED`.
4. Reading another user's `/users/{otherUid}/private/info` PII document -> `PERMISSION_DENIED`.
5. Unscoped `list` query on `/requests` by an unrelated third user -> `PERMISSION_DENIED`.
6. Modifying a `Delivery Verified` donation back to `Available` -> `PERMISSION_DENIED`.
7. Creating a donation with `donorUid` spoofed to another user's UID -> `PERMISSION_DENIED`.
8. Writing a 10KB string into `foodName` or `donationId` -> `PERMISSION_DENIED`.
9. Client forging `createdAt` timestamp in the past/future instead of `request.time` -> `PERMISSION_DENIED`.
10. Unverified email account attempting write operations -> `PERMISSION_DENIED`.
11. Unrelated user deleting a community fridge inventory item -> `PERMISSION_DENIED`.
12. Non-admin updating `/reports/{reportId}` status to `Resolved` -> `PERMISSION_DENIED`.
