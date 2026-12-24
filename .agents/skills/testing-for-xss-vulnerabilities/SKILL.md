---
name: testing-for-xss-vulnerabilities
description: >-
  Audits web applications and React/TypeScript SPAs for reflected, stored, and DOM-based
  Cross-Site Scripting (OWASP A03:2021), unsafe DOM sinks, dangerous URL schemes (javascript:,
  data:, mailto: injection), and missing output encoding or CSP defenses. Use when reviewing
  user-input rendering, forms, links, search fields, or client-side routing.
---

# Testing for XSS Vulnerabilities (Antigravity Edition)

Adapted from `mukul975/Anthropic-Cybersecurity-Skills` (`testing-for-xss-vulnerabilities`, Apache-2.0) for Antigravity static code review and safe local browser verification. Only test applications you own or have written permission to assess.

## When to Use

- Auditing React/Vue/Angular/vanilla JS apps for DOM-based, reflected, or stored XSS.
- Reviewing forms, `href` / `mailto:` / `tel:` links, CSV/clipboard exports, search filters, and HTML rendering.
- Checking CSP coverage against script injection.

## Antigravity Workflow

1. **Map Dangerous Sinks in Source Code** (`run_command`, PowerShell):
   ```powershell
   Select-String -Path (Get-ChildItem -Path src,index.html -Recurse -File).FullName -Pattern 'dangerouslySetInnerHTML|innerHTML|outerHTML|document\.write|eval\(|new Function|setTimeout\(\s*[''"]|setInterval\(\s*[''"]|insertAdjacentHTML|window\.location|location\.href|href=|src=' -CaseSensitive:$false
   ```
2. **Map Attacker-Controlled Sources**:
   - `window.location` (`pathname`, `search`, `hash`, `href`), `document.referrer`, `window.name`, `postMessage`, `localStorage`, and all form inputs (`clientName`, `companyName`, `email`, `phone`, `requirements`, `estimatedValue`, `fullName`, `rejectionReason`, `payoutNote`).
3. **Check Context-Specific Risks**:
   - **HTML/JSX body**: verify React text nodes are used (auto-escaped), no `dangerouslySetInnerHTML`.
   - **URL / `href` context**: check `href={mailto:...}`, `href={tel:...}`, and dynamic external links for `javascript:` / `data:` scheme injection, CRLF/header injection (`\r`, `\n`), or missing `encodeURIComponent()` / `rel="noopener noreferrer"`.
   - **Clipboard / CSV / Mailto exports**: check `encodeURIComponent`, newline injection, and `execCommand` fallback behavior.
   - **Stored `localStorage` data**: if XSS ever occurs, confirm what sensitive data (PII, session tokens, employee hashes) would be exposed.
   - **Validation regexes**: check for ReDoS risk on user-supplied strings.
4. **Safe Local Verification** (`browser` subagent, local dev server only):
   - Submit benign non-destructive probe strings (e.g., `<b>probe</b>` or `x" onmouseover="void(0)`) into form fields and verify they render as literal escaped text, never executing markup.
5. **Report & Remediate**:
   - Cite exact file/line, context (HTML / URL / DOM / JS), exploitability, and fix (protocol allowlisting, `encodeURIComponent`, CSP headers, safe DOM APIs).

## Attribution & Reference

- Upstream source: https://github.com/mukul975/Anthropic-Cybersecurity-Skills/tree/main/skills/testing-for-xss-vulnerabilities (Apache-2.0)
