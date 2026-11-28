# KaamFlow Business Domains

Status: Implemented core workflows

## Firestore layout

```text
users/{uid}/businesses/{businessId}
businesses/{businessId}/
  members/{uid}
  customers/{customerId}
  jobTypes/{jobTypeId}
  jobs/{jobId}
  paymentEvents/{eventId}
  paymentIdempotency/{key}
  files/{fileId}
  auditEvents/{eventId}
userCustomerLinks/{uid}
```

Browser clients never read or write Firestore directly. Every operation goes
through a server route that verifies the session cookie, tenant membership and
permission before calling the Admin SDK.

## Authorization

- `requireTenantContext` reads the user's membership mirror and the business
  status, then checks the required permission.
- Missing membership, suspended membership and suspended businesses all return
  the same generic `FORBIDDEN` response.
- Owners and managers can operate across the workspace.
- Employees can only see and update jobs assigned to them and can only record
  payments on those jobs.
- Customers can only access their own linked jobs through `/portal`.
- Ownership cannot be changed through the member endpoint; owner role creation
  only happens with workspace creation.

## Customers and jobs

- Customers and jobs are always stored under the same `businesses/{businessId}`
  boundary.
- Job types are versioned templates with validated custom fields. Historical
  jobs keep the schema version used at creation.
- Status transitions are server-enforced:
  `inquiry -> confirmed -> in_progress -> ready -> delivered`.
- Delivered jobs are immutable until an authorized reopen creates an audit
  event and returns the job to `in_progress`.

## Payments

- Amounts are integer paisa. Client-provided balances are never trusted.
- Payment events are append-only.
- `runTransaction` writes the event, idempotency marker and job balance
  snapshot atomically.
- Refunds create separate negative events and cannot exceed paid balance.
- Duplicate idempotency keys return the original event and create an audit
  event without changing balances.

## Files

- Private keys stay in environment variables or secret manager.
- The browser requests upload authorization from the server.
- Upload tokens expire after 10 minutes and are HMAC-SHA1 signed with the
  ImageKit private key.
- Allowed MIME types are JPEG, PNG, WebP and PDF; maximum size is 10 MB.
- Resource ownership is verified before a pending file record is created.

## Audit and reporting

- Sensitive operations append events under the tenant boundary.
- Reports are calculated server-side from bounded job and payment queries.
- Audit and report access require explicit permissions.

## API surface

- `/api/v1/auth/*`: CSRF token plus session create/read/revoke.
- `/api/v1/businesses`: list and create workspaces.
- `/api/v1/businesses/{businessId}`: workspace detail.
- `/customers`, `/jobs`, `/job-types`, `/payments`, `/files`, `/members`,
  `/audit`, `/reports`: tenant-scoped domain operations.
- `/api/v1/portal/link`, `/api/v1/portal/jobs`: customer self-service.

All mutations require same-origin checks, double-submit CSRF tokens and rate
limiting.
