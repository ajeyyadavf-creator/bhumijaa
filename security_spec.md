# Security Specification — Netra AI District Camp Portal

## 1. Data Invariants
1. All writes require an authenticated Firebase user with `request.auth.token.email_verified == true`.
2. Participant rows (`entries/{entryId}`) contain PII (`mobile`). Only the owning camp operator (`resource.data.ownerId == request.auth.uid`) or a verified District Admin (`isAdmin()`) may `get` or `list` them.
3. No `entries/{entryId}` document may be created without an existing parent `/camps/{campId}` owned by the same `ownerId` (or written by a verified admin matching the camp's `ownerId`).
4. `ownerId`, `campId`, and `createdAt` are strictly immutable on update.
5. All timestamps (`createdAt`, `updatedAt`) MUST equal `request.time`.
6. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters long.
7. `/settings/district` holds only non-PII district & block metadata; readable by signed-in users, writable strictly by admins.
8. `/admins/{uid}` is writable strictly by verified admins; regular users cannot escalate their own privileges.
9. Array field `settings.blocks` is bounded (`size() <= 40`) with element type check on index 0 when non-empty.
10. All string fields enforce explicit `.size()` limits matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated read of `/entries`** -> `PERMISSION_DENIED`.
2. **Operator B attempting `get`/`list` of Operator A's `/entries` (PII leak)** -> `PERMISSION_DENIED`.
3. **Unverified email spoofing bootstrap admin email (`email_verified: false`)** -> `PERMISSION_DENIED`.
4. **Shadow field injection (`isAdmin: true`, `verified: true`) on `/camps` create** -> `PERMISSION_DENIED`.
5. **Orphan entry create with non-existent `campId`** -> `PERMISSION_DENIED`.
6. **Cross-tenant entry create with another operator's `campId`** -> `PERMISSION_DENIED`.
7. **Self-promotion write to `/admins/{selfUid}` by non-admin** -> `PERMISSION_DENIED`.
8. **Mutating immutable `ownerId` or `createdAt` on `/entries` update** -> `PERMISSION_DENIED`.
9. **Invalid mobile format (`"98765abcde"` or 15 digits) in `/entries`** -> `PERMISSION_DENIED`.
10. **Client-spoofed `createdAt` timestamp (not `request.time`)** -> `PERMISSION_DENIED`.
11. **Oversized document ID poisoning (`1500` chars or invalid chars)** -> `PERMISSION_DENIED`.
12. **Invalid `reportStatus` value (`"critical"` outside enum) or >40 blocks array** -> `PERMISSION_DENIED`.
