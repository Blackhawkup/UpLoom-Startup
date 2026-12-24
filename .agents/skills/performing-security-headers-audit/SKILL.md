---
name: performing-security-headers-audit
description: >-
  Audits HTTP security headers including CSP, HSTS, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy, and cookie attributes to identify missing or misconfigured
  browser-level protections. Use when auditing a web application, reviewing Vercel/Nginx/server
  configs, or checking browser hardening before deployment.
---

# Performing Security Headers Audit (Antigravity Edition)

Adapted from `mukul975/Anthropic-Cybersecurity-Skills` (`performing-security-headers-audit`, Apache-2.0) for Antigravity workspace workflows on Windows PowerShell and live web apps.

## When to Use

- Auditing deployed or local web applications for missing browser-level protections (CSP, HSTS, clickjacking, MIME sniffing, referrer/permissions leakage).
- Reviewing static hosting headers config (`vercel.json`, `netlify.toml`, `_headers`, Nginx/Apache configs).
- Running pre-deployment security hardening checks.

## Antigravity Workflow

1. **Inspect Hosting & HTML Config First** (`read_file`):
   - Check `vercel.json` / server config for a `headers` block.
   - Check `index.html` for `<meta http-equiv="Content-Security-Policy">`, external CDN scripts/fonts, inline `<script>` / `<style>`, and SRI (`integrity=`) attributes.
2. **Fetch Live Response Headers** (`run_command`, Windows PowerShell 5.1):
   ```powershell
   foreach ($path in @('/', '/employee', '/privacy-policy', '/terms-of-service')) {
     Write-Host "=== $path ==="
     $resp = Invoke-WebRequest -Uri "http://127.0.0.1:3000$path" -Method Head -UseBasicParsing
     $resp.Headers.GetEnumerator() | Sort-Object Key | Format-Table -AutoSize
   }
   ```
3. **Evaluate Required Headers**:
   - `Content-Security-Policy` (CSP): check for missing policy, `'unsafe-inline'`, `'unsafe-eval'`, wildcard `*`, missing `frame-ancestors`, missing `base-uri 'self'`, missing `object-src 'none'`.
   - `Strict-Transport-Security` (HSTS): `max-age=31536000; includeSubDomains; preload` (enforced on HTTPS production host).
   - `X-Content-Type-Options`: `nosniff`.
   - `X-Frame-Options`: `DENY` or `SAMEORIGIN` (plus CSP `frame-ancestors`).
   - `Referrer-Policy`: `strict-origin-when-cross-origin` or `no-referrer`.
   - `Permissions-Policy`: disable unused APIs (`camera=(), microphone=(), geolocation=()`).
   - `Cross-Origin-Opener-Policy` / `Cross-Origin-Resource-Policy` where applicable.
   - Information leakage: check `Server`, `X-Powered-By`, verbose headers.
   - Cookie attributes (when cookies exist): `Secure`, `HttpOnly`, `SameSite=Lax|Strict`.
4. **Verify Live Behavior** (`browser` subagent if CSP is added):
   - Confirm zero unexpected CSP violation console errors on interactive routes.
5. **Report & Remediate**:
   - Classify each finding using `performing-web-application-vulnerability-triage` (OWASP A05:2021).
   - Provide copy-ready `vercel.json` / server header configuration tailored to the app's real asset origins (fonts, APIs, CDNs).

## Attribution & Reference

- Upstream source: https://github.com/mukul975/Anthropic-Cybersecurity-Skills/tree/main/skills/performing-security-headers-audit (Apache-2.0)
