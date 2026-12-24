---
name: testing-for-broken-access-control
description: >-
  Audits web applications and APIs for broken access control (OWASP A01:2021), including
  vertical and horizontal privilege escalation, client-side-only authorization checks, IDOR,
  missing session validation, and account takeover paths. Use when reviewing authentication,
  RBAC roles, admin portals, multi-user data access, or SPA route protection.
---

# Testing for Broken Access Control (Antigravity Edition)

Adapted from `mukul975/Anthropic-Cybersecurity-Skills` (`testing-for-broken-access-control`, Apache-2.0) for Antigravity static review + `browser` subagent verification. Only test applications you own or have explicit authorization to assess.

## When to Use

- Auditing role-based access control (RBAC) between roles (e.g., Admin vs Employee vs Unauthenticated).
- Checking SPA routes, state stores, API endpoints, and `localStorage`/cookie session handling for authorization bypasses.
- Validating tenant/user data isolation, soft-delete enforcement, and horizontal access checks (IDOR).

## Antigravity Workflow

1. **Build the Role & Action Access Matrix** (`read_file` on router, store, and role components):
   - Enumerate every route (`/`, `/employee`, `/privacy-policy`, `/terms-of-service`), view, and mutating action.
   - Map allowed vs denied actions per role (`Guest`, `Sales Employee`, `Admin`).
2. **Test Enforcement Layer (Client vs Server)**:
   - Flag any authorization check implemented exclusively in frontend JS, React state, or `localStorage`.
   - Verify whether modifying `localStorage` / session state grants unauthenticated Admin access (vertical privilege escalation) or lets one employee view/modify another employee's leads (horizontal escalation / IDOR).
3. **Check Lifecycle & State Transitions**:
   - Can a soft-deleted / archived account still log in or keep an active session?
   - Can a locked resource (e.g., approved lead) still be edited/deleted via direct function/API calls?
   - Can a user bypass mandatory first-login onboarding by manipulating storage/state?
   - Is email uniqueness / admin email reservation enforced server-side?
   - Check brute-force protection: rate limiting, lockout, or MFA on login endpoints.
4. **Optional Live Verification** (`browser` subagent):
   - Verify normal UI enforcement across Guest -> Sales -> Admin -> Archived transitions with zero unintended access paths.
   - Do **not** test against unauthorized production targets.
5. **Document Findings**:
   - Classify each gap under OWASP A01:2021 (or A07:2021 for auth/session), state exact file/line references, and provide server-side enforcement fixes (e.g., Postgres RLS policies, HttpOnly session cookies, RBAC middleware).

## Attribution & Reference

- Upstream source: https://github.com/mukul975/Anthropic-Cybersecurity-Skills/tree/main/skills/testing-for-broken-access-control (Apache-2.0)
