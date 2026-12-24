---
name: performing-cryptographic-audit-of-application
description: >-
  Systematically audits an application's cryptographic primitives, password hashing, key/salt
  management, randomness, and client-side vs server-side security boundaries to detect weak
  algorithms, hardcoded credentials/hashes, insufficient KDFs, or predictable IDs. Use when
  reviewing auth code, password storage, hashing, encryption, or token generation.
---

# Performing Cryptographic Audit of Application (Antigravity Edition)

Adapted from `mukul975/Anthropic-Cybersecurity-Skills` (`performing-cryptographic-audit-of-application`, Apache-2.0) with complete trigger metadata and Antigravity static-analysis steps.

## When to Use

- Reviewing authentication, password hashing, credential storage, or encryption code.
- Checking client-side code for secrets, salts, precomputed hashes, or misplaced cryptographic trust boundaries.
- Auditing random ID, token, password, or IV generation.

## Antigravity Workflow

1. **Search Source Code for Crypto & Secret Patterns** (`run_command`, PowerShell):
   ```powershell
   Select-String -Path (Get-ChildItem -Path src -Recurse -File).FullName -Pattern 'md5|sha-?1|sha-?256|sha256|crypto|pbkdf2|argon2|bcrypt|scrypt|Math\.random|localStorage|sessionStorage|password|salt|secret|token|apiKey|btoa|atob' -CaseSensitive:$false
   ```
2. **Audit Weakness Categories**:
   | Category | Examples | Risk Level |
   | --- | --- | --- |
   | Client-side Auth / Trust | Password hashes, salts, or admin checks shipped in frontend JS bundle | Critical |
   | Hardcoded Secrets | API keys, passwords, private keys, or static salts in source | Critical |
   | Weak Password Hashing / KDF | Plain SHA-256/MD5/SHA-1 instead of Argon2id/scrypt/bcrypt/high-iteration PBKDF2 with per-user random salt | High |
   | Poor Entropy | `Math.random()` used for temp passwords, tokens, session IDs, or nonces | High |
   | Insecure Storage | Sensitive PII/auth state stored in plaintext `localStorage` | High |
   | Weak Encryption / Mode | DES, 3DES, RC4, Blowfish, ECB mode, reused IVs | High |
   | Deprecated Protocols | SSLv3, TLS 1.0, TLS 1.1, HTTP production endpoints | High |
3. **Validate Remediation Criteria**:
   - Move authentication and authorization to a trusted backend (e.g., Supabase Auth, Auth.js, or server API).
   - Use Argon2id / bcrypt / scrypt (or PBKDF2 >= 600,000 iterations) with a unique per-user CSPRNG salt.
   - Use `crypto.getRandomValues()` (CSPRNG) for generated passwords and tokens — never `Math.random()`.
   - Never embed passwords, static password hashes, or static salts in public client bundles.

## Attribution & Reference

- Upstream source: https://github.com/mukul975/Anthropic-Cybersecurity-Skills/tree/main/skills/performing-cryptographic-audit-of-application (Apache-2.0)
