# Frenza Mandi Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Public Catalog vs. Protected Administration**: `menuItems`, `offers`, and `branches` are publicly readable (`get`, `list`) so visitors can browse dishes, branch prices, sold-out indicators, active offers, and opening hours. All mutations (`create`, `update`, `delete`) require a verified Firebase Auth admin (`isAdmin()`).
2. **PII Isolation on Customer Orders**: `orders` documents contain customer PII (`customerName`, `customerPhone`, `deliveryAddress`). Unauthenticated guests can create a new order with strict schema validation and initial status forced to `'received'`, but guests can never read, list, update, or delete orders. Only verified admins can read, list, update order status (`received`, `preparing`, `out for delivery`, `delivered`), or delete orders.
3. **Immutability & Temporal Integrity**: All `createdAt` and `updatedAt` fields must match `request.time` via `serverTimestamp()`. On order updates, customer details, ordered items, branch, and subtotal are immutable—only `status` and `updatedAt` may change.
4. **No Shadow Fields**: Every collection enforces exact field keys (`keys().hasAll(...)` + `keys().hasOnly(...)`) plus explicit string `.size()` limits, integer/number bounds, and `isValidId()` path validation.

## 2. The "Dirty Dozen" Attack Payloads
1. **Ghost Field Injection on MenuItem**: Creating/updating a `menuItems` document with extra `{ isFeaturedHack: true }` — rejected by `hasOnly`.
2. **Unauthenticated Menu Price Tampering**: Guest attempting `updateDoc` on `/menuItems/al-faham-mandi` — rejected by `isAdmin()`.
3. **Unverified Admin Email Spoof**: User with `email: "guru42ragav@gmail.com"` and `email_verified: false` attempting admin write — rejected by `request.auth.token.email_verified == true`.
4. **Privilege Escalation into `/admins`**: Non-owner user writing `/admins/{theirUid}` to grant themselves staff privileges — rejected by `isOwnerEmail()`.
5. **PII Order List Scraping**: Unauthenticated user running `getDocs(collection(db, 'orders'))` — rejected by `allow list: if isAdmin()`.
6. **PII Single Order Read**: Unauthenticated user running `getDoc(doc(db, 'orders', orderId))` — rejected by `allow get: if isAdmin()`.
7. **Order Status Spoofing on Creation**: Guest submitting a new order with `status: "delivered"` instead of `"received"` — rejected by `incoming().status == 'received'`.
8. **Backdated Timestamp Spoofing**: Submitting `createdAt: Timestamp.fromMillis(0)` instead of `serverTimestamp()` — rejected by `incoming().createdAt == request.time`.
9. **ID Poisoning**: Creating `/orders/` with a 1.5KB junk document ID or invalid characters `../bad` — rejected by `isValidId(orderId)`.
10. **Order Subtotal/Item Mutation During Status Update**: Staff or attacker altering `subtotal` or `items` when updating order `status` — rejected by `affectedKeys().hasOnly(['status', 'updatedAt'])` and immutability assertions.
11. **Unbounded Array / Resource Exhaustion**: Submitting an order with `items` containing > 30 elements or a 5,000-character `deliveryAddress` — rejected by `data.items.size() <= 30` and `data.deliveryAddress.size() <= 350`.
12. **Invalid Branch or Category Enum**: Creating a `menuItems` record with `category: "Desserts"` or `branchId: "unknown-branch"` — rejected by enum allowlist checks.
