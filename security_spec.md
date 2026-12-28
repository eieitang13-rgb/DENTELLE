# Security Specification — DENTELLE Storefront

## 1. Data Invariants
1. **Public Catalog, Admin-Only Mutations**: Guests and signed-in customers may read `/products/{productId}` and `/storeSettings/public`, but only verified admins can create, update, or delete catalog items or store settings.
2. **Registration-Gated Checkout & Order Ownership**: Only verified authenticated users may create `/orders/{orderId}` where `userId == request.auth.uid`. Orders can only be read/listed by their owning customer or an admin.
3. **PII Isolation**: Customer shipping details (`email`, `fullName`, `phone`, `address`, `province`, `postalCode`) live strictly in `/users/{userId}/private/{docId}` and are readable/writable only by `userId` or an admin.
4. **Bootstrapped Verified Admin**: Admin access requires either an `/admins/{uid}` document or `request.auth.token.email == 'eieitang13@gmail.com'` with `request.auth.token.email_verified == true`.
5. **Immutable Audit & Temporal Integrity**: `createdAt`, `userId`, `uid`, and `orderNumber` cannot change after creation; `createdAt` / `updatedAt` must equal `request.time`.
6. **Terminal State Locking**: Customers cannot modify an order once `status` reaches `completed` or `cancelled`, and cannot change `paymentStatus` to `paid` or set `trackingNumber`.

## 2. Dirty Dozen Adversarial Payloads (All Expected: PERMISSION_DENIED)
1. **Guest Product Write**: Unauthenticated write to `/products/dt-hack`.
2. **Customer Self-Admin Escalation**: Customer writes `{ uid: self, email: self }` to `/admins/{self}`.
3. **Email Spoofing Admin Bypass**: Token with `email: 'eieitang13@gmail.com'` and `email_verified: false` updating `/products/dt-001-hoodie`.
4. **Shadow Field Injection on Order**: Creating an order with an extra ghost field `discountOverride: 9999`.
5. **Order Ownership Spoofing**: Creating an order with `userId: 'other-user-uid'`.
6. **Self-Mark Order Paid**: Customer creating an order with `paymentStatus: 'paid'` or updating `paymentStatus: 'paid'`.
7. **State Shortcutting**: Customer updating an order from `pending_payment` straight to `shipped` or modifying `trackingNumber`.
8. **Cross-User PII Read**: Authenticated user A reading `/users/userB/private/info`.
9. **Blanket Order List Scraping**: Authenticated non-admin querying `/orders` without `where('userId', '==', auth.uid)`.
10. **ID Poisoning**: Creating `/products/` with a 1500-character or space-containing document ID.
11. **Value Poisoning / Oversized Array**: Updating a product with `sizes` containing 50 elements or `price: -500`.
12. **Timestamp Forgery**: Creating `/orders/dt-fake` with client timestamp instead of `request.time`.
