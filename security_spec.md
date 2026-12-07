# Security Specification — Linda Mwananchi Party Membership Registry

## 1. Data Invariants
1. **Identity Integrity**: Every user profile `users/{uid}` and private record `users/{uid}/private/info` is strictly bound to `request.auth.uid == uid` on self-creation, and `registeredByUid` on `members/{memberId}` must equal `request.auth.uid` on creation.
2. **No Self-Assigned Admin Privilege**: A standard user creating `users/{uid}` must have `role == 'agent'` and `status == 'active'`, unless they are the verified bootstrapped administrator (`mutheeevan@gmail.com` with `email_verified == true`) or already hold an `admins/{uid}` grant. Users cannot escalate their own `role` or `status` on update.
3. **PII Isolation**: Member PII (`nationalId`, `phone`, `email`) and user private info (`users/{uid}/private/info`) are never exposed via blanket `isSignedIn()` reads. Agents may only `get` or `list` members where `resource.data.registeredByUid == request.auth.uid`. Only verified Admins (`isAdmin()`) can read/list all members or audit logs.
4. **Verification State Locking**: Newly registered members must start with `verificationStatus == 'pending'`. Agents cannot self-verify (`verified`) or reject (`rejected`) members, nor edit a member once `verificationStatus` reaches `'verified'` or `'rejected'`. Only Admins can transition `verificationStatus` or override locked records.
5. **Temporal Integrity & Path Hardening**: All `createdAt` and `updatedAt` timestamps must match `request.time`. All document IDs (`userId`, `memberId`, `logId`) must match `^[a-zA-Z0-9_\-]+$` with length <= 128.
6. **Immutable Audit Trail**: `audit_logs/{logId}` documents cannot be updated or deleted by anyone (including admins).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Profile Create**: Non-admin user attempts to create `/users/attackerUid` with `{ role: "admin", status: "active", ... }` -> MUST return `PERMISSION_DENIED`.
2. **Self-Role Escalation on Profile Update**: Agent attempts to update `/users/agentUid` changing `{ role: "admin" }` -> MUST return `PERMISSION_DENIED`.
3. **Admin Grant Forgery**: Agent attempts to create `/admins/agentUid` -> MUST return `PERMISSION_DENIED`.
4. **Email Spoofing Admin Bypass**: Unverified token (`email_verified: false`, `email: "mutheeevan@gmail.com"`) attempts to list `/members` -> MUST return `PERMISSION_DENIED`.
5. **PII Cross-Agent Read**: Agent A attempts `get` on `/members/memberOwnedByAgentB` -> MUST return `PERMISSION_DENIED`.
6. **Blanket Query Scraping**: Agent A attempts `list` on `/members` without `where('registeredByUid', '==', agentAUid)` -> MUST return `PERMISSION_DENIED`.
7. **User Private Info Cross-Read**: Agent A attempts `get` on `/users/agentB/private/info` -> MUST return `PERMISSION_DENIED`.
8. **Member Self-Verification**: Agent creates a member with `verificationStatus: "verified"` -> MUST return `PERMISSION_DENIED`.
9. **Terminal State Tampering**: Agent attempts to update `fullName` on a member whose `verificationStatus == "verified"` -> MUST return `PERMISSION_DENIED`.
10. **Shadow / Ghost Field Injection**: Agent creates a member with an undeclared field `{ isExempt: true }` -> MUST return `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Agent creates a member with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> MUST return `PERMISSION_DENIED`.
12. **ID Poisoning / Resource Exhaustion**: Agent attempts to create `/members/aaa...` (1500-char ID) or `notes` > 500 chars -> MUST return `PERMISSION_DENIED`.
