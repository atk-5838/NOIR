# Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any path outside `/users/{userId}` and `/orders/{orderId}` is denied (`read, write: if false`).
2. **Owner-Only PII Isolation (`/users/{userId}`)**: A user profile contains PII (`email`, `phone`, `streetAddress`). Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, or `update` their own document. Blanket `list` on `/users` is denied.
3. **Owner-Only Order Integrity (`/orders/{orderId}`)**: Every order must bind `userId == request.auth.uid`, enforce server timestamp `createdAt == request.time`, bound `items.size() >= 1 && items.size() <= 30`, validate numeric totals (`>= 0`), and lock `userId` and `createdAt` against modification. Orders can only be read (`get` or `list`) when `resource.data.userId == request.auth.uid`.
4. **Strict Key & Size Enforcement**: Every create enforces `hasAll` + `hasOnly` to block shadow fields, and every string field checks `.size() <= maxLength`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `get` on `/users/user_1` -> Denied (`isSignedIn()` fails).
2. Cross-user `get` on `/users/user_2` by `user_1` -> Denied (`isOwner` fails).
3. `list` query on `/users` by signed-in user -> Denied (`allow list: if false`).
4. Shadow field injection (`isAdmin: true`) in `create` on `/users/user_1` -> Denied (`hasOnly` fails).
5. Unverified email user writing to `/users/user_1` -> Denied (`email_verified == true` fails).
6. Forged `uid` (`uid: "user_2"`) inside `/users/user_1` -> Denied (`data.uid == request.auth.uid` fails).
7. Oversized `streetAddress` (> 200 chars) on `/users/user_1` -> Denied (`.size() <= 200` fails).
8. Client-spoofed `createdAt` timestamp (not `request.time`) on `/orders/ord_1` -> Denied.
9. Creating order on `/orders/ord_1` with `userId: "victim_uid"` -> Denied (`incoming().userId == request.auth.uid` fails).
10. Unbounded `items` array (> 30 items) or empty `items` array on `/orders/ord_1` -> Denied.
11. Unscoped `list` query on `/orders` without matching `userId == request.auth.uid` -> Denied (`resource.data.userId == request.auth.uid` fails).
12. Modifying `total` or `userId` on an existing `/orders/ord_1` -> Denied (`allow update: if false` for customer orders).
