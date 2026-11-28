# KaamFlow

Business operations, simplified.

KaamFlow is a security-first, multi-tenant business operations platform for
local businesses. It centralizes customers, jobs, configurable industry
workflows, private files, payment records and reporting in one workspace.

Current status: the product is deployed to `https://kaamflow-prod.vercel.app`
with Firebase Auth, Firestore, ImageKit upload authorization, Vercel alerting,
and a demo workspace seeder. Workspaces include job types, workflow rules,
invitations, customer portal links, files, reports, notifications, analytics
with a 14-day timeline, plan selection, and owner-triggered JSON backups.
Invitations can be shared by `mailto:` but are not sent by a mail provider,
and plan selection does not process payments. Scheduled Firestore backups remain
skipped because the Firebase project has billing disabled.

## Stack

- Next.js App Router, React, TypeScript
- Tailwind CSS and shadcn/ui
- Firebase Authentication and Cloud Firestore
- Firebase Admin SDK and Firebase Emulator Suite
- ImageKit upload authorization with private keys kept server-side
- Zod, React Hook Form, Vitest, Playwright

## Local development

```bash
corepack pnpm install
corepack pnpm dev
```

Open `http://localhost:3000`. The existing `.env.local` targets the live
Firebase project. To use emulators instead, start them with
`corepack pnpm firebase:emulators` and use the emulator values from
`.env.example` in a separate local environment.

After signing in, open `/dashboard` and choose **Create demo workspace** to
populate customers, job types, jobs, payments, audit events, and a customer
portal link.

## Verification

```bash
corepack pnpm format:check
corepack pnpm check
corepack pnpm build
```

`corepack pnpm check` runs lint, typecheck, and 78 tests across 20 files.
See `docs/product/PRD.md` for product requirements and
`docs/security/SECURITY-BASELINE.md` for mandatory security rules.
