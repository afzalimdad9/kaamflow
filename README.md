# KaamFlow

Business operations, simplified.

KaamFlow is a security-first, multi-tenant business operations platform for
local businesses. It centralizes customers, jobs, configurable industry
workflows, private files, payment records and reporting in one workspace.

Current status: core product workflows are implemented. Production deployment,
backup restoration, monitoring configuration and live credentials remain
operational tasks.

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
cp .env.example .env.local
corepack pnpm firebase:emulators
corepack pnpm dev
```

Open `http://localhost:3000` for the application and `http://127.0.0.1:4000`
for the Firebase Emulator UI.

## Verification

```bash
corepack pnpm check
corepack pnpm build
```

See `docs/product/PRD.md` for product requirements and
`docs/security/SECURITY-BASELINE.md` for mandatory security rules.
