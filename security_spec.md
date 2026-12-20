# NOTEBOOK Security Specification

## Data Invariants
1. **Strict Owner Isolation**: Every collection lives under `/users/{userId}`. Only the authenticated, verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read, list, create, update, or delete records inside their namespace.
2. **PII Isolation**: User email, display name, and preferences live exclusively inside `/users/{userId}` with no cross-user reads or blanket `isSignedIn()` rules.
3. **Immutable Ownership & Timestamps**: `ownerId`, `createdAt`, and relational IDs (`noteId`, `habitId`) cannot change after creation. `createdAt`/`updatedAt`/`savedAt`/`timestamp` are strictly validated against `request.time`.
4. **Strict Keys & Bounded Types**: Every `create` verifies `hasAll` + `hasOnly`. Every `update` validates the full schema helper plus `affectedKeys().hasOnly(...)`. Every string has `.size() <= MAX`. Every array has `.size() <= 10` (or bounded limit).
5. **Path Variable Hardening**: Every single-document `get`, `create`, `update`, `delete` enforces `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## Dirty Dozen Adversarial Payloads (all must fail with PERMISSION_DENIED)
1. Cross-user read on `/users/{victimId}/notes/{noteId}` by another signed-in user.
2. Cross-user list query on `/users/{victimId}/expenses`.
3. Identity spoofing: creating a note with `ownerId: "victimUid"` inside own path.
4. Unverified email spoof: write where `email_verified` is `false`.
5. Shadow field injection: creating a note with extra field `isAdmin: true`.
6. Ghost update: updating a task with extra field `verified: true`.
7. Value poisoning: updating a note `title` with a 1MB string or boolean.
8. ID poisoning: creating a document with a 500-char ID or invalid characters (`../bad`).
9. Orphaned version write: creating `/users/{uid}/notes/{missingNoteId}/versions/{v1}` where parent note does not exist.
10. Timestamp forgery: creating an expense with `createdAt` set to a fake past timestamp instead of `request.time`.
11. Unbounded array attack: adding 50 labels to a note (`labels.size() > 10`).
12. Negative/invalid expense amount: creating an expense with `amount: -50` or string `"100"`.
