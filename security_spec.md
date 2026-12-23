# Security Specification & Threat Model — ApkNest

## 1. Data Invariants
- Every document ID in `/apps/{appId}`, `/categories/{categoryId}`, `/settings/{settingId}`, and `/admins/{userId}` must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
- Only verified admins (`request.auth != null && request.auth.token.email_verified == true` and either matching bootstrapped admin email `ffkhairul12@gmail.com` or existing `/admins/{uid}` document) may create or delete apps, categories, settings, or admin records.
- Public catalog browsing (`get`/`list` on `/apps` and `/categories`, `get` on `/settings/site`) is intentionally open and contains zero PII.
- Public visitors can only perform strict single-purpose counter updates on `/apps/{appId}`: incrementing `views` by `+1`, incrementing `downloads` by `+1`, adjusting `likes` by `+1` or `-1`, or submitting a rating (`ratingCount` `+1`, `rating` clamped `0..5`), always accompanied by `updatedAt == request.time`.
- Shadow/ghost fields are strictly rejected via `keys().hasAll(...) && keys().hasOnly(...)` on create and `diff().affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated `create` on `/apps/evil` -> `PERMISSION_DENIED`
2. Unauthenticated `delete` on `/apps/capcut-pro` -> `PERMISSION_DENIED`
3. Spoofed admin email (`ffkhairul12@gmail.com` with `email_verified: false`) writing `/settings/site` -> `PERMISSION_DENIED`
4. Non-admin authenticated user mutating `/apps/capcut-pro` `downloadUrl` -> `PERMISSION_DENIED`
5. Shadow field injection (`isVerified: true`) on `/apps` `create` -> `PERMISSION_DENIED`
6. Value poisoning: setting `downloads: 999999` in a single public counter update -> `PERMISSION_DENIED`
7. Value poisoning: setting `rating: 99` in a public rating update -> `PERMISSION_DENIED`
8. Resource exhaustion: `title` with length > 120 characters -> `PERMISSION_DENIED`
9. ID poisoning: creating `/apps/bad$id%20with%20spaces` or > 128 chars -> `PERMISSION_DENIED`
10. Temporal spoofing: setting `createdAt` to client-chosen past timestamp -> `PERMISSION_DENIED`
11. Self-escalation: non-admin user creating `/admins/{ownUid}` -> `PERMISSION_DENIED`
12. Unauthorized PII read: non-admin user calling `list` on `/admins` -> `PERMISSION_DENIED`
