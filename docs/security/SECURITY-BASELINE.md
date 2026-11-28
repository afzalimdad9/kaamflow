# KaamFlow Security Baseline

Status: Mandatory

## Principles

1. Deny by default.
2. Least privilege.
3. Server-authoritative operations.
4. Tenant isolation.
5. Defense in depth.
6. Auditability.
7. Data minimization.
8. Fail closed.

## Authentication

- Verify Firebase ID tokens.
- Use secure, revocable session cookies.
- Require email verification before business operations.
- Protect sensitive actions with recent authentication.

## Authorization

- Verify account status.
- Verify active business membership.
- Verify required permission.
- Verify resource ownership.
- Validate every Admin SDK operation independently.

## Database

- Default-deny Firestore Rules.
- No unrestricted client writes.
- Validate document ownership.
- Use transactions for financial consistency.
- Enforce tenant-aware repository methods.

## Media

- Keep ImageKit private credentials server-side.
- Use signed uploads.
- Restrict file types and sizes.
- Validate uploaded asset ownership.
- Protect private file delivery.
- Clean up orphaned uploads.

## API

- Validate request bodies.
- Apply rate limits.
- Protect cookie-authenticated mutations against CSRF.
- Sanitize error responses.
- Avoid exposing tenant existence.
- Enforce pagination and query limits.

## Implemented controls

- Secure Firebase session cookies with revocation and recent-auth checks.
- Same-origin and double-submit CSRF checks on every cookie-authenticated
  mutation.
- Per-endpoint rate limits.
- Server-side tenant membership, permission and resource ownership checks.
- Append-only payment events with transactional balance snapshots and
  idempotency keys.
- Server-generated ImageKit upload authorization with MIME and size checks.
- Append-only audit events for sensitive operations.

## Financial operations

- Immutable payment ledger.
- Server-calculated balances.
- Idempotency keys.
- Transactional balance updates.
- Explicit reversals and refunds.
- Audit every financial operation.

## Release gate

- Cross-tenant tests pass.
- RBAC tests pass.
- Firestore Rules tests pass.
- IDOR tests pass.
- Dependency checks pass.
- No unresolved critical or high-severity vulnerabilities.
- Backup restoration is verified.
