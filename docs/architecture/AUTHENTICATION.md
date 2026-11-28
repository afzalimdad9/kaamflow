# KaamFlow Authentication

Status: Phase 2.1 implementation

## Flow

1. The browser signs in with Firebase Auth using in-memory persistence.
2. The browser requests `GET /api/v1/auth/csrf` and stores the returned token in memory.
3. The browser posts the Firebase ID token to `POST /api/v1/auth/session` with
   `Origin`, `Cookie`, and `x-csrf-token` headers.
4. The server verifies the ID token with Firebase Admin, requires verified email,
   requires recent authentication, upserts the user document, and creates a
   Firebase session cookie.
5. The server returns the session user and a fresh CSRF token, then sets:
   - `kaamflow_session`: HttpOnly, Secure in production, SameSite=Lax, 5 days.
   - `kaamflow_csrf`: readable by JavaScript, Secure in production, SameSite=Lax, 5 days.
6. `GET /api/v1/auth/session` verifies the session cookie with revocation checks
   and returns the current user.
7. `DELETE /api/v1/auth/session` revokes Firebase refresh tokens, clears both
   cookies, and signs out the browser Firebase user.

## Server boundary

- Firebase Admin SDK is accessed only through `src/lib/firebase/admin.ts`.
- User records live in `users/{uid}` with deny-by-default Firestore Rules.
- The browser never receives Admin SDK capabilities.
- Session verification rechecks user status and email verification on every
  protected request.

## CSRF and origin checks

- All cookie-authenticated mutations require a same-origin `Origin` header.
- Mutations also require the double-submit CSRF token: the `kaamflow_csrf`
  cookie value must match the `x-csrf-token` request header.
- CSRF tokens are compared with `timingSafeEqual`.
- `GET /api/v1/auth/csrf` is safe because the token is not readable cross-origin.

## Error model

API responses use:

```json
{ "success": true, "data": {} }
```

or:

```json
{ "success": false, "error": { "code": "CODE", "message": "Safe message" } }
```

Unexpected errors are logged server-side and returned as `INTERNAL_ERROR` with
a generic message.

## Emulator notes

- Development uses `demo-kaamflow`, Auth emulator on `9099`, and Firestore
  emulator on `8080`.
- Set `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true` and `FIREBASE_AUTH_EMULATOR_HOST`
  in `.env.local` for local development.
- Do not commit real Firebase credentials or service account files.

## Remaining work

- Login/register/reset UI pages and forms.
- Email verification callback and resend flow.
- Business membership, permissions, and resource ownership checks.
- Rate limiting and audit events for authentication outcomes.
