# KaamFlow Architecture Baseline

Version: 1.0
Status: Approved baseline

## Runtime

- Next.js App Router with React and TypeScript.
- Tailwind CSS with shadcn/ui (Radix primitives, Nova style, neutral base,
  Lucide icons).
- Firebase Authentication, Cloud Firestore, Admin SDK and emulator suite.
- ImageKit for private media storage and delivery.
- Firebase App Hosting as the target deployment platform.

## Trust boundary

The browser is untrusted. Sensitive mutations pass through Next.js server
boundaries where identity, membership, permission, resource ownership and
business rules are verified before any database or media operation.

Firebase Admin SDK stays server-side and is imported only through
`src/lib/firebase/admin.ts`, which is protected by `server-only`.

## Authentication

Session cookies, CSRF, origin checks and the server-only Firebase Admin boundary
are documented in `docs/architecture/AUTHENTICATION.md`.

## Business domains

Tenant layout, authorization rules, job workflow, payment ledger and file
security are documented in `docs/architecture/BUSINESS-DOMAINS.md`.

## Data boundary

Firestore is organized under `businesses/{businessId}`. Customers, jobs,
members, payments, files, events, audit logs and settings live beneath that
boundary. Platform-level data lives under `platform/`.

## Request lifecycle

Request validation, session verification, account status, membership,
permission, resource ownership, business rules, transaction, audit event,
safe response.

## Environments

Development uses the reserved demo project `demo-kaamflow` with emulators.
Staging and production use separate Firebase projects and separate ImageKit
credentials. Credentials are never reused across environments or committed
to Git.
