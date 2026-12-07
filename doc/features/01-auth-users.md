# Authentication, user accounts and role access

**Requirement coverage:** FR-01, FR-02, FR-03, FR-04, FR-05  
**SRS phase:** 1 (some prerequisite functionality may be implemented earlier)  
**Dependencies:** Foundation; admin verification in 14

The requirements below come from Farmora SRS v1.0. Routes, schemas, implementation decisions and acceptance scenarios are proposed engineering specifications, not quotations from the SRS. Read [shared API contract](../../shared/API-CONTRACT.md), [decisions](../../shared/DECISIONS.md) and the counterpart feature before modifying contracts.

## SRS requirements

### FR-01 — User Registration

The system shall allow users to create accounts using:

* Name  
* Email  
* Phone number  
* Password  
* User role

The system shall validate required fields before account creation.

### FR-02 — User Login

The system shall allow registered users to log in securely.

### FR-03 — Role-Based Access Control

The system shall provide role-based access to:

* Farmer dashboard  
* Customer dashboard  
* Administrator dashboard

### FR-04 — Password Management

Users shall be able to:

* Reset password  
* Change password  
* Recover account

### FR-05 — Account Verification

Farmers may require additional verification before they can publish crop listings.

## Authentication architecture (revised)

Better Auth in the Next.js server is the only credential/session authority. Kysely and PostgreSQL are used for its identity tables. Express owns domain profiles, role/status and business permissions via Prisma. The browser sends only the Better Auth cookie to the same-origin Next.js backend-for-frontend (BFF). The BFF validates the session using Better Auth server APIs, then signs a short-lived internal JWT with JOSE (explicit additional frontend dependency). Express verifies signature, issuer, audience and expiry and loads the domain user by trusted `sub`. It rejects suspended accounts and ignores client-provided role/user IDs. Never implement a parallel password/login/refresh system in Express. See [auth integration](../../shared/AUTH-INTEGRATION.md).

## Routes and contract

- Better Auth handler: `/api/auth/[...all]` in Next.js; use library signup, signin, signout, session and recovery operations, not duplicate Express endpoints.
- `POST /auth/enroll` — internal authenticated BFF; `{role: FARMER|CUSTOMER, phone}`; creates domain user once using trusted identity; returns safe profile. No admin enrollment, no role changes on replay.
- `GET /auth/me` — authenticated BFF; returns canonical domain profile and role/status, or explicit enrollment-required response.
- `PATCH /users/me` — authenticated BFF; name, phone, profilePhotoId. Better Auth owns identity email; email changes follow verified identity workflow.
- Farmer verification endpoints remain in feature 02 and 14.

## Implementation steps
1. Inspect existing Better Auth configuration, tables and app routes. Configure server-only PostgreSQL/Kysely and Nodemailer reset flow; preserve existing users.
2. Build HeroUI registration/login/recovery forms; collect public farmer/customer role and phone. Complete enrollment after verified session, with onboarding retry if interrupted. Route by domain `/auth/me`, not editable browser metadata.
3. Build server-only BFF proxy with explicit route/method allowlist, trusted origin checks on mutations, internal token signing and safe forwarding of request bodies/media. Reject no-session calls on protected paths.
4. Build account and password change using Better Auth, role layouts and suspension/enrollment states; clear UI on logout. Do not expose DB URLs, signing key or internal JWT to browser.
5. Test login, logout, reset email, enrollment retry, denied admin registration, suspended user and role redirect.

## Acceptance tests / definition of done

One session authority; authenticated enrollment succeeds once; admin registration rejected; invalid tokens and suspended accounts denied; recovery uses Better Auth; role and resource authorization enforced in Express even if UI is bypassed. No password hash or session token returned in DTOs.
