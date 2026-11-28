# KaamFlow — Product Requirements Document

Version: 1.0
Status: Approved baseline
Product: KaamFlow
Document ID: KF-PRD-001
Architecture: Multi-tenant SaaS
Market: Local businesses
Initial region: Pakistan
Currency: PKR
Timezone: Asia/Karachi
Primary language: English
Hosting: Firebase App Hosting
Billing: Later milestone

## 1. Executive summary

KaamFlow is a multi-tenant business management platform for small and
medium-sized local businesses. It centralizes customer management, job
tracking, configurable workflows, industry-specific job requirements,
reference files, payment records, employee assignments and reporting.

The product replaces disconnected tools such as WhatsApp, paper registers,
spreadsheets and phone galleries with one secure business workspace.

Product vision: make professional business operations software accessible
to local businesses without requiring technical expertise.

Product mission: help business owners spend less time tracking work manually
and more time serving customers and growing their businesses.

## 2. Problem statement

Local businesses commonly manage operations through disconnected tools:

- WhatsApp for customer communication.
- Paper registers for job tracking.
- Spreadsheets for payments.
- Phone galleries for reference images.
- Manual reminders for deadlines.
- Verbal instructions for employee assignments.

| Problem                          | Consequence                  |
| -------------------------------- | ---------------------------- |
| Lost customer information        | Poor customer experience     |
| Untracked jobs                   | Missed deadlines             |
| Manual payment tracking          | Financial discrepancies      |
| Unorganized images               | Incorrect job specifications |
| No employee accountability       | Operational confusion        |
| No centralized reports           | Poor business decisions      |
| Unrestricted information sharing | Customer privacy risks       |

## 3. Target users

- **Business owner:** owns the workspace, employees, operations, finances
  and settings.
- **Business manager:** manages daily operations, customers, jobs and
  reporting within granted permissions.
- **Employee:** works on assigned jobs and performs authorized updates.
- **Customer:** views only their own jobs and relevant progress through a
  protected portal.
- **Platform administrator:** manages platform-level operations,
  subscriptions, abuse reports and support. Platform administrators do not
  automatically receive unrestricted access to tenant records.

## 4. Industry scope

The platform supports multiple industries through configurable templates,
not separate applications.

| Industry                  | Business-specific information           |
| ------------------------- | --------------------------------------- |
| Tailoring and alterations | Measurements, fabric, garment type      |
| Electronics repair        | Device, serial number, fault, warranty  |
| Printing and packaging    | Dimensions, quantity, material, artwork |
| Furniture manufacturing   | Materials, dimensions, finish           |
| Automotive services       | Vehicle details, service type           |
| Signage and advertising   | Design, dimensions, installation        |
| Customized gifts          | Personalization, reference images       |
| Other service businesses  | Custom fields and workflows             |

Adding a new industry must not require changing the underlying job
architecture.

## 5. Universal domain model

The universal unit of work is a **Job**: a piece of work performed for a
customer. Common fields cover customer, status, pricing, assignment, due
date, events and files. Industry-specific fields are stored as validated
custom fields tied to a versioned job-type schema.

Default lifecycle:

1. Inquiry
2. Confirmed
3. In Progress
4. Ready
5. Delivered

Stages are configurable. Invalid transitions are rejected. Returning a
delivered job to an earlier stage requires an explicit, authorized
reopening operation with an audit record.

## 6. Core user journeys

### Journey A — Business registration

1. User creates an account.
2. User verifies their email.
3. User creates a business workspace.
4. User selects an industry.
5. Platform creates the business and owner membership.
6. User enters the business dashboard.

### Journey B — Customer and job creation

1. Employee searches for an existing customer.
2. Employee creates a customer if none exists.
3. Employee creates a job and selects a job type.
4. Employee enters validated industry-specific fields.
5. Employee records pricing and delivery date.
6. Job is saved under the correct tenant and customer.

### Journey C — Job completion

1. Employee receives an assignment.
2. Work progress and reference files are updated.
3. Manager reviews completed work.
4. Job moves to ready and then delivered.
5. Final payment is reconciled.
6. Full job history remains available to authorized users.

### Journey D — Payment recording

1. Authorized user opens a job.
2. Payment amount and method are submitted.
3. Server validates permission, ownership and amount.
4. Immutable ledger entry is written.
5. Job balance snapshot is recalculated transactionally.
6. Audit event is recorded.

## 7. Functional requirements

P0 is required for initial production release. P1 is important subsequent
functionality. P2 is a future enhancement.

| ID     | Requirement                    | Priority |
| ------ | ------------------------------ | -------- |
| FR-001 | User registration and login    | P0       |
| FR-002 | Email verification             | P0       |
| FR-003 | Secure session management      | P0       |
| FR-004 | Business workspace creation    | P0       |
| FR-005 | Multi-tenant data isolation    | P0       |
| FR-006 | Business membership management | P0       |
| FR-007 | Role-based authorization       | P0       |
| FR-008 | Customer management            | P0       |
| FR-009 | Job creation and management    | P0       |
| FR-010 | Custom job fields              | P0       |
| FR-011 | Configurable job workflows     | P0       |
| FR-012 | Job assignments                | P0       |
| FR-013 | Secure file uploads            | P0       |
| FR-014 | Payment ledger                 | P0       |
| FR-015 | Audit logging                  | P0       |
| FR-016 | Customer job tracking          | P0       |
| FR-017 | Business reporting             | P1       |
| FR-018 | Notifications                  | P1       |
| FR-019 | Employee invitations           | P0       |
| FR-020 | Subscription billing           | P2       |
| FR-021 | Advanced analytics             | P2       |
| FR-022 | WhatsApp integration           | P2       |
| FR-023 | Urdu localization              | P2       |

## 8. Non-functional requirements

- Security: deny-by-default authorization.
- Performance: target p95 API response below 500 ms for ordinary
  lightweight operations, excluding external dependencies.
- Availability: target 99.9% monthly availability after stabilization.
- Scalability: multiple independent tenants without cross-tenant coupling.
- Maintainability: modular domain architecture.
- Accessibility: WCAG 2.2 AA target.
- Responsiveness: mobile, tablet and desktop.
- Reliability: transactional financial operations.
- Observability: structured logs, errors and security events.
- Data protection: encrypted transport and managed encryption at rest.
- Recovery: documented backup and restoration procedures.

These are measurable engineering targets, not assumed guarantees.

## 9. Out of scope for initial release

- Full accounting and tax software.
- Inventory and warehouse management.
- Payroll.
- Point-of-sale hardware integration.
- Payment gateway processing.
- Native Android and iOS applications.
- Automated WhatsApp messaging.
- AI-powered job processing.

## 10. Business rules

| ID     | Rule                                                                  |
| ------ | --------------------------------------------------------------------- |
| BR-001 | Every business resource belongs to exactly one tenant.                |
| BR-002 | Access requires active membership or explicit customer authorization. |
| BR-003 | A job and its customer belong to the same business.                   |
| BR-004 | Employees act only through their effective permissions.               |
| BR-005 | Job transitions follow configured workflow rules.                     |
| BR-006 | Historical payment entries are immutable.                             |
| BR-007 | Refunds and corrections create new financial events.                  |
| BR-008 | Ownership cannot be changed through an ordinary member update.        |
| BR-009 | File ownership is verified before association with a job.             |
| BR-010 | Sensitive changes create audit events.                                |
| BR-011 | Suspended businesses cannot perform normal operations.                |
| BR-012 | Historical jobs retain their original custom-field schema version.    |

## 11. Initial role model

Authorization is enforced on the server. The UI reflects permissions but is
never the enforcement mechanism.

| Capability          | Owner | Manager                | Employee      | Customer    |
| ------------------- | ----- | ---------------------- | ------------- | ----------- |
| Business settings   | Full  | Limited                | No            | No          |
| Customer management | Full  | Full                   | Restricted    | Own profile |
| Job management      | Full  | Full                   | Assigned jobs | Own jobs    |
| Payment records     | Full  | Full                   | Record only   | View own    |
| Employee management | Full  | Manage permitted roles | No            | No          |
| Reports             | Full  | Full                   | Restricted    | No          |
| Audit logs          | Full  | Limited                | No            | No          |

## 12. Security requirements

### Identity and authentication

- SEC-001: every protected operation requires authenticated identity.
- SEC-002: Firebase ID tokens are verified server-side.
- SEC-003: session cookies are HttpOnly, Secure in production and
  appropriately SameSite.
- SEC-004: session creation and revocation are supported.
- SEC-005: email verification is required before business operations.
- SEC-006: sensitive account changes require recent authentication.
- SEC-007: account suspension immediately prevents new operations.

### Authorization and tenancy

- SEC-008: every tenant-owned resource contains a tenant boundary.
- SEC-009: every server operation verifies tenant membership.
- SEC-010: permissions are checked for every sensitive action.
- SEC-011: resource ownership is validated independently of client input.
- SEC-012: Firestore Rules deny access by default.
- SEC-013: Admin SDK operations implement independent authorization.
- SEC-014: membership revocation invalidates subsequent access.
- SEC-015: platform administration is separated from tenant administration.

### Data and API protection

- SEC-016: incoming payloads are validated with Zod or equivalent schemas.
- SEC-017: endpoints implement appropriate rate limits.
- SEC-018: cookie-authenticated mutations have CSRF protection.
- SEC-019: responses do not expose private tenant information.
- SEC-020: secrets are never committed to Git.
- SEC-021: sensitive errors are sanitized.
- SEC-022: pagination and query limits are enforced.
- SEC-023: audit events are generated for sensitive operations.

### File security

- SEC-024: upload authorization is generated server-side.
- SEC-025: file size and type are restricted.
- SEC-026: file association verifies tenant and resource ownership.
- SEC-027: private media does not rely on URL obscurity.
- SEC-028: unauthorized file retrieval is rejected.
- SEC-029: orphaned uploads are handled safely.

### Financial security

- SEC-030: payment entries are immutable.
- SEC-031: payment operations are transactionally consistent.
- SEC-032: idempotency prevents duplicate payment recording.
- SEC-033: refunds are separate financial events.
- SEC-034: client-provided balances are never authoritative.

A release cannot pass its security gate unless cross-tenant attempts are
rejected, privilege escalation is prevented, revoked users cannot reuse old
sessions, customer access is scoped to authorized records, unverified users
cannot perform business operations, financial calculations happen in trusted
server code, file authorization is tested, Firestore Rules tests pass and no
high-severity vulnerability remains unresolved.

## 13. Threat model

A practical STRIDE-inspired model is used.

| Threat                 | Mitigation                                          |
| ---------------------- | --------------------------------------------------- |
| Spoofing               | Firebase identity verification and session controls |
| Tampering              | Server validation and immutable financial events    |
| Repudiation            | Append-only audit history                           |
| Information disclosure | Tenant isolation, private media and safe responses  |
| Denial of service      | Rate limiting, quotas and abuse monitoring          |
| Elevation of privilege | RBAC, resource authorization, membership checks     |

Additional explicitly tested classes: IDOR, CSRF, SSRF, stored XSS,
malicious uploads, replay attacks and race conditions.

No general-purpose Firestore Admin API is exposed to the browser. Trusted
server services are the authority for business operations.

## 14. Data classification

| Classification      | Examples                                        | Protection                                          |
| ------------------- | ----------------------------------------------- | --------------------------------------------------- |
| Public              | Marketing pages                                 | Public access                                       |
| Internal            | Business configuration                          | Authenticated membership                            |
| Confidential        | Customer details and jobs                       | Tenant and role authorization                       |
| Highly confidential | Measurements, private images, financial history | Strict authorization, auditing, restricted delivery |
| Secrets             | Service credentials and private keys            | Environment or secret manager only                  |

Personal data collection is minimized, retention policies are defined and
lawful export and deletion processes are supported.

## 15. Product acceptance criteria

Business acceptance:

- A business can register and create a workspace.
- A business can add customers.
- A business can create and track jobs.
- Different industries can configure different fields.
- Employees can work on assigned jobs.
- Payments can be recorded and reconciled.
- Customers can view authorized job progress.
- Owners can see business reports.

Security acceptance:

- No cross-tenant access.
- No unauthorized role escalation.
- No unrestricted database access.
- Private files are protected.
- Financial events are auditable.
- Sessions can be revoked.
- Security tests pass.

Production acceptance:

- Staging and production are isolated.
- Automated CI is operational.
- Monitoring is operational.
- Backups are configured and restore-tested.
- Privacy and legal documents are published.
- Production smoke tests pass.

## 16. Release policy

Every release must pass type checking, linting, unit tests, integration
tests, authorization tests, security tests, production build and deployment
smoke tests. No unresolved critical or high-severity security finding may be
accepted without a documented decision and mitigation.

## 17. Product strategy

Initial focus is the universal customer-to-job-to-payment workflow. Industry
differences are handled through configurable templates. Subscription billing
is added after the operational product is validated with real businesses.
