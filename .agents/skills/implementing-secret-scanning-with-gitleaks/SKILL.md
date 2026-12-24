---
name: implementing-secret-scanning-with-gitleaks
description: >-
  Scans git repositories, commit history, and working trees for hardcoded secrets, passwords,
  API keys, tokens, private keys, and sensitive hashes using Gitleaks or PowerShell fallback
  patterns, and sets up pre-commit/CI secret scanning gates. Use when auditing a repo for
  credential leaks or configuring secret-scanning hygiene.
---

# Implementing Secret Scanning with Gitleaks (Antigravity Edition)

Adapted from `mukul975/Anthropic-Cybersecurity-Skills` (`implementing-secret-scanning-with-gitleaks`, Apache-2.0) with Windows PowerShell 5.1 fallback checks when `gitleaks` is not installed.

## When to Use

- Auditing current files and git commit history for leaked secrets, API keys, credentials, or hashes.
- Checking `.gitignore` coverage for `.env`, keys, and local credentials.
- Adding pre-commit or GitHub Actions secret scanning with Gitleaks.

## Antigravity Workflow

1. **Run Gitleaks if Installed** (`run_command`, PowerShell):
   ```powershell
   if (Get-Command gitleaks -ErrorAction SilentlyContinue) {
     gitleaks detect --source . --report-format json --report-path gitleaks-report.json --redact -v
   } else {
     Write-Host "gitleaks not installed; running PowerShell pattern scan."
   }
   ```
2. **Fallback Pattern Scan Across Working Tree & Git History** (`run_command`, PowerShell):
   ```powershell
   # Check tracked + untracked source/config files (excluding node_modules and dist)
   $files = Get-ChildItem -Path . -Recurse -File | Where-Object { $_.FullName -notmatch '\\(node_modules|dist|\.git|Assets)\\' }
   Select-String -Path $files.FullName -Pattern 'AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z\-_]{35}|ghp_[0-9A-Za-z]{36}|sk-[0-9A-Za-z]{20,}|BEGIN (RSA|EC|OPENSSH|PRIVATE) KEY|password\s*[:=]|passwordHash|SALT|SECRET|api[_-]?key' -CaseSensitive:$false
   ```
   ```powershell
   # Check git history for sensitive filenames or .env commits
   git log --all --stat -- '*.env*' '*.pem' '*.key' '*secret*' '*credential*'
   ```
3. **Check `.gitignore` Coverage** (`read_file`):
   - Ensure `.env`, `.env.*`, `*.pem`, `*.key`, `gitleaks-report.json`, and local credential files are ignored.
4. **Remediation Rules**:
   - Rotate any exposed credential immediately (removing from HEAD alone does not erase git history).
   - Never commit hardcoded passwords, static password hashes, or static salts to public/frontend repos.
   - Recommend adding Gitleaks in GitHub Actions (`.github/workflows/secret-scanning.yml`) and pre-commit hooks for ongoing protection.

## Attribution & Reference

- Upstream source: https://github.com/mukul975/Anthropic-Cybersecurity-Skills/tree/main/skills/implementing-secret-scanning-with-gitleaks (Apache-2.0)
