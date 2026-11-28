# ADR-0001: Modular Monolith Architecture

Status: Accepted

## Context

KaamFlow needs clear domain boundaries, secure tenant isolation and
maintainable development without excessive operational overhead.

## Decision

Use a modular monolith built on the Next.js App Router.

Separate the codebase into:

- Presentation: React components, forms and dashboards.
- API: Next.js Route Handlers under `/api/v1`.
- Application services: use cases, permissions and workflows.
- Infrastructure: Firebase, ImageKit and notification adapters.
- Domain: entities, policies, business rules and validation schemas.

## Database

Use Cloud Firestore with business-rooted collections. Every tenant-owned
resource is scoped to a business document.

## Authentication

Use Firebase Authentication with server-verified sessions for protected
operations.

## Authorization

Use centralized server-side RBAC plus resource-level authorization.
Firestore Rules default to deny. Admin SDK access always performs independent
authorization checks.

## Media

Use ImageKit with server-authorized signed uploads and protected delivery.

## Consequences

Advantages: simpler deployment, clear module ownership, lower operational
overhead, centralized authorization and easier testing.

Trade-off: modules share one deployment unit, so strong domain boundaries
must be maintained deliberately.
