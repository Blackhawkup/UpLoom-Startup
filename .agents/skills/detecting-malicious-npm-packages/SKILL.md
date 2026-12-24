---
name: detecting-malicious-npm-packages
description: >-
  Audits npm manifests (package.json) and lockfiles (package-lock.json) for known
  vulnerabilities, suspicious install/lifecycle scripts, typosquatting, non-registry URLs,
  and supply-chain risks using npm audit and static lockfile inspection. Use when vetting
  dependencies, reviewing package.json/package-lock.json, or running supply-chain checks.
---

# Detecting Malicious npm Packages (Antigravity Edition)

Adapted from `mukul975/Anthropic-Cybersecurity-Skills` (`detecting-malicious-npm-packages`, Apache-2.0) for safe static inspection in Antigravity on Windows PowerShell.

> **Safety Notice:** Never run lifecycle scripts from untrusted packages. Inspect `package.json`, `package-lock.json`, and `node_modules` statically first, and use `npm install --ignore-scripts` if analyzing a suspect package.

## When to Use

- Auditing `package.json` and `package-lock.json` for vulnerable, outdated, or suspicious packages.
- Checking whether installed dependencies define `preinstall` / `install` / `postinstall` scripts.
- Detecting unpinned, `git+`, `http://`, or unexpected non-`registry.npmjs.org` resolved URLs.

## Antigravity Workflow

1. **Run `npm audit` (Read-Only Advisory Check)** (`run_command`, PowerShell):
   ```powershell
   npm audit --json
   ```
2. **Inspect Lockfile Sources & Integrity** (`run_command`, Node — avoids PowerShell 5.1 `ConvertFrom-Json` errors on empty root `""` keys in lockfile v3):
   ```powershell
   node -e "
   const lock = require('./package-lock.json');
   const pkgs = Object.entries(lock.packages || {}).filter(([k]) => k);
   const nonReg = pkgs.filter(([,v]) => v.resolved && !v.resolved.startsWith('https://registry.npmjs.org/'));
   const noInt = pkgs.filter(([,v]) => v.resolved && !v.integrity);
   const scripts = pkgs.filter(([,v]) => v.hasInstallScript);
   console.log('Total packages:', pkgs.length);
   console.log('Non-registry resolved:', nonReg.length, nonReg.map(([k,v]) => k + ' -> ' + v.resolved));
   console.log('Missing integrity:', noInt.length, noInt.map(([k]) => k));
   console.log('Has install scripts:', scripts.length, scripts.map(([k]) => k));
   "
   ```
3. **Inspect Direct Dependencies & Project Scripts** (`read_file` on `package.json`):
   - Confirm package names match legitimate publishers (no typosquatting).
   - Check `scripts` in `package.json` for unexpected shell downloads, obfuscation, or exfiltration.
4. **Optional External Scanners** (if installed):
   - `guarddog npm verify package.json`
   - `osv-scanner --lockfile=package-lock.json`
5. **Report Findings**:
   - Classify known CVEs (`OWASP A06:2021`) and note severity, affected package, patched version, and whether the vulnerability is dev-only vs production runtime.

## Attribution & Reference

- Upstream source: https://github.com/mukul975/Anthropic-Cybersecurity-Skills/tree/main/skills/detecting-malicious-npm-packages (Apache-2.0)
