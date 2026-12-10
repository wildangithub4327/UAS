# BangBin Security Specification (Payload-First TDD)

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped verified admin (`wild23043bd@student.nurulfikri.ac.id`) or UIDs explicitly listed in `/admins/{uid}` with verified emails may approve/reject partners, manage articles, update pickup schedules, manage DropBin stations, or read contact messages.
2. **Partner Registration Integrity**: A newly created `/partners/{uid}` document MUST have `uid == request.auth.uid`, `status == 'Pending'`, `totalCollectedKg == 0`, `rejectionReason == ''`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
3. **Partner PII Isolation & Tiered Updates**: Partners can read and update ONLY their own document (`/partners/{request.auth.uid}`). Partners CANNOT alter `status`, `rejectionReason`, `totalCollectedKg`, `uid`, `email`, or `createdAt`.
4. **Approved Partner Pickup Gate**: Only partners whose `/partners/{uid}.status == 'Approved'` may create `/pickupRequests/{requestId}` documents, with initial `status == 'Requested'` and `actualWeightKg == 0`.
5. **Published Article Visibility**: Public readers can only `get` or `list` `/articles/{articleId}` documents where `status == 'Published'`. Drafts are strictly restricted to Admins.
6. **Schedule Settings Authority**: `/settings/pickupSchedule` is readable by public/partners to view operational days, hours, and daily quota, but writable exclusively by Admins.
7. **Contact Form Write-Only Public Access**: Public users can create `/contacts/{contactId}` with `status == 'Baru'` and `createdAt == request.time`, without read/list/update/delete access.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Self-Approval Spoof**: Unverified or newly registering user creates `/partners/{uid}` with `status: "Approved"`.
2. **Identity Spoofing on Partner Create**: User A creates `/partners/{userB_uid}` with `uid: userB_uid`.
3. **Mitra Privilege Escalation Update**: Pending/Approved Mitra updates their own `/partners/{uid}` to set `status: "Approved"` or `totalCollectedKg: 99999`.
4. **Cross-Mitra PII Read**: Mitra A attempts `get` or `list` on `/partners/{mitraB_uid}`.
5. **Shadow Ghost Field Injection**: User creates `/partners/{uid}` with an extra field `isAdmin: true`.
6. **Unverified Email Admin Spoof**: Token has `email: "wild23043bd@student.nurulfikri.ac.id"` but `email_verified: false`.
7. **Draft Article Leak**: Public user queries `/articles` without filtering `status == 'Published'` or fetches a `Draft` article directly.
8. **Non-Admin Article Publish**: Mitra attempts to create or update `/articles/{articleId}`.
9. **Pending Mitra Pickup Bypass**: Mitra with `status: "Pending"` attempts to create `/pickupRequests/{id}`.
10. **Pickup Status Tampering**: Approved Mitra updates their `/pickupRequests/{id}` to `status: "Completed"` and `actualWeightKg: 500`.
11. **Schedule Hijack**: Non-admin user attempts to overwrite `/settings/pickupSchedule` with `dailyQuota: 0`.
12. **Resource Exhaustion / ID Poisoning**: Attacker writes a 2KB document ID or 50KB `title` string into `/contacts/{longId}` or `/articles/{longId}`.
