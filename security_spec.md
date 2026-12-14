# Security Specification — Forma & Code Admin Inbox

## 1. Data Invariants
1. **Public Create, Zero Public Read**: Unauthenticated visitors may only `create` documents in `/inquiries/{inquiryId}`. No non-admin user may ever `get`, `list`, `update`, or `delete` any inquiry (strict PII isolation for client emails and messages).
2. **Initial Status & Timestamp Integrity**: Every newly created inquiry must have `status == 'new'`, `createdAt == request.time`, and `updatedAt == request.time`. Client-forged statuses (`'replied'`) or backdated timestamps are rejected.
3. **Immutable Client & Routing Fields**: Once created, an admin can only mutate `status`, `adminNote`, and `updatedAt` (`updatedAt == request.time`); original submission fields (`referenceCode`, `name`, `email`, `ccEmail`, `company`, `scope`, `customScope`, `budget`, `customBudget`, `timeline`, `message`, `recipientEmail`, `createdAt`) remain immutable.
4. **Verified Admin Gate**: Admin checks require `request.auth != null && request.auth.token.email_verified == true` matching the bootstrapped studio admin emails or an existing `/admins/$(request.auth.uid)` document, with no admin emails exposed in client bundles.
5. **Path & Payload Bounds**: Every document ID matches `^[a-zA-Z0-9_-]+$` (`<= 128` chars) and every string enforces explicit `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated `get` / `list` on `/inquiries`**: Anonymous visitor attempts to read client emails -> `PERMISSION_DENIED`.
2. **Authenticated Non-Admin `list` on `/inquiries`**: Random signed-in Google user tries to list `/inquiries` -> `PERMISSION_DENIED`.
3. **Spoofed Unverified Email Admin**: Signed-in token has `email: 'piyushshahgzb1@gmail.com'` with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Create**: Create inquiry with extra ghost key `isAdminApproved: true` -> `PERMISSION_DENIED` (`hasOnly` rejects).
5. **Pre-approved Status Injection on Create**: Create inquiry with `status: 'replied'` instead of `'new'` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery on Create**: Create inquiry with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
7. **Oversized Message Payload (Denial of Wallet)**: Create inquiry with `message` > 4000 chars -> `PERMISSION_DENIED`.
8. **Malformed Document ID Poisoning**: Create `/inquiries/bad$id..1500chars` -> `PERMISSION_DENIED` (`isValidId` rejects).
9. **Short / Empty Message Bypass**: Create inquiry with `message` < 20 chars or empty `name` -> `PERMISSION_DENIED`.
10. **Invalid Enum Injection**: Create inquiry with `scope: 'arbitrary-hack'` -> `PERMISSION_DENIED`.
11. **Admin Mutating Client Email on Update**: Admin attempts to alter `email` or `createdAt` during an update -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(['status', 'adminNote', 'updatedAt'])` + immutability check rejects).
12. **Self-Promotion to `/admins/{uid}`**: Non-admin authenticated user attempts `setDoc` on `/admins/{theirUid}` -> `PERMISSION_DENIED`.
