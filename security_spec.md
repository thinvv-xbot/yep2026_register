# Security Specification — XBOT Magazine YEP 2026 RSVP

## 1. Data Invariants
- Collection `/registrations/{userId}` stores at most **one** RSVP document per verified Google account, keyed strictly by `request.auth.uid`.
- Unauthenticated or unverified-email users (`request.auth.token.email_verified != true`) cannot read or write any document.
- Only the document owner (`userId == request.auth.uid`) can `get`, `create`, or `update` their own registration.
- `allow list` and `allow delete` are strictly denied (`false`) to prevent PII scraping or accidental deletion of RSVP records.
- Immutable identity/audit fields (`userId`, `email`, `passId`, `createdAt`) cannot be altered after creation.
- Timestamps (`createdAt`, `updatedAt`) must equal server `request.time`.
- Conditional integrity:
  - When `attendance == 'yes'`: `guestCount` is an integer in `0..10`, `guestNames.size() <= guestCount`, `declineReason == ''`.
  - When `attendance == 'no'`: `guestCount == 0`, `guestNames.size() == 0`, `declineReason.size() >= 1 && declineReason.size() <= 160`.
- Strict key allowlist blocks any shadow/ghost fields on both `create` and `update`.
- `photoDataUrl` is optional (empty string `''` when omitted) and when present must be a valid `data:image/(jpeg|webp|png);base64,` URI capped at `160000` characters to stay well within Firestore's 1 MiB document limit.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Create**: Create `/registrations/abc` with `auth = null`. → `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Create with `email_verified = false`. → `PERMISSION_DENIED`.
3. **Impersonate Another UID (Path Poisoning)**: User A writes to `/registrations/userB`. → `PERMISSION_DENIED`.
4. **Impersonate Another `userId` Field**: User A writes `/registrations/userA` with `userId: "userB"`. → `PERMISSION_DENIED`.
5. **Email Spoofing**: User A writes `email: "boss@xbot.vn"` different from `request.auth.token.email`. → `PERMISSION_DENIED`.
6. **Shadow Field Injection**: Create includes extra field `isAdmin: true`. → `PERMISSION_DENIED`.
7. **PII Cross-Read**: User B attempts `get` on `/registrations/userA`. → `PERMISSION_DENIED`.
8. **List Scraping**: User A attempts `list` on `/registrations`. → `PERMISSION_DENIED`.
9. **Immutable Field Tampering**: Update attempts to change `passId`, `email`, `userId`, or `createdAt`. → `PERMISSION_DENIED`.
10. **Fake Client Timestamp**: Create/update passes a backdated client timestamp instead of `request.time`. → `PERMISSION_DENIED`.
11. **Guest Overflow / Type Poisoning**: `guestCount: 99`, `guestNames` size > 10, or `guestNames[0]` is a number. → `PERMISSION_DENIED`.
12. **State Inconsistency**: `attendance: "no"` with `declineReason: ""` or `guestCount: 2`. → `PERMISSION_DENIED`.
13. **Photo Data URI Poisoning / Oversize**: `photoDataUrl: "javascript:alert(1)"`, `data:image/svg+xml;base64,...`, or a 500 KB string > `160000` chars. → `PERMISSION_DENIED`.

