# PlayVault Security Specification

## 1. Data Invariants
- Only verified admins (`request.auth.token.email_verified == true` and either the bootstrapped admin email `lovetasmim@gmail.com` or an existing `/admins/{uid}` document) may create, edit, publish/draft, or delete `/items/{itemId}` records.
- Non-admin visitors may read and query only `published` items (`status == 'published'`). Draft items are strictly hidden from public reads and queries.
- All `coverImageUrl` and `downloadUrl` strings must match safe URL patterns (`https://`, `http://`, `/api/`, or `/src/assets/` for cover images). `javascript:`, `data:`, and `vbscript:` URIs are strictly rejected.
- No PII (email, phone, address) is stored in `/items` or `/items/{itemId}/ratings`.
- Document IDs (`itemId`, `adminId`, `userId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
- `ownerId` and `createdAt` are immutable after creation. Server timestamps (`request.time`) are mandatory on `createdAt` and `updatedAt`.
- Non-admin verified users may increment `downloads` on a published item by exactly `+1` only, touching no other field except `updatedAt`.
- Users may only create/update their own rating document under `/items/{itemId}/ratings/{userId}` with `stars` as an integer in `[1, 5]`.
- `/admins/{adminId}` is immutable from client SDKs (no self-assigned admin elevation).

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Create**: Guest attempts `POST /items/bad1` with valid schema -> `PERMISSION_DENIED`.
2. **Non-Admin Create**: Verified non-admin attempts to upload a game -> `PERMISSION_DENIED`.
3. **Spoofed Email Admin**: Unverified account with `email == 'lovetasmim@gmail.com'` and `email_verified == false` attempts create -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Admin attempts create with extra key `isSystemApproved: true` -> `PERMISSION_DENIED`.
5. **Malicious XSS Download URL**: Admin attempts create with `downloadUrl: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Admin attempts create with 200-char or special-char `itemId` (`"../etc/passwd"`) -> `PERMISSION_DENIED`.
7. **Unbounded Array**: Admin attempts create with 15 tags -> `PERMISSION_DENIED`.
8. **Fake Timestamp**: Admin attempts create with client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
9. **Immutable Field Tamper**: Admin attempts update changing `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
10. **Download Jump Attack**: Non-admin verified user attempts update changing `downloads` from `10` to `9999` -> `PERMISSION_DENIED`.
11. **Self-Admin Elevation**: Non-admin user attempts `setDoc('/admins/' + uid, { role: 'admin' })` -> `PERMISSION_DENIED`.
12. **Draft Read Leak**: Guest or non-admin attempts `get` or `list` on a `status: 'draft'` item -> `PERMISSION_DENIED`.
