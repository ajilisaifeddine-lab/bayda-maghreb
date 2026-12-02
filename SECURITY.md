# Security Policy / سياسة الأمان

## Supported Versions

| Version | Status |
| :--- | :--- |
| 2.1.x | Supported |
| < 2.1.0 | Upgrade recommended |

## Architecture & Safety Guarantees

- **Zero-Telemetry & Offline-First:** Student code, dialect notebooks, and classroom sessions remain in local browser storage (`localStorage` / `IndexedDB`) with zero external analytics servers or tracking cookies.
- **Isolated Execution:** Code execution runs inside a sandboxed Web Worker (`engine.worker.ts`) with AST step limits (`2,000` steps) and a `4.5s` automatic termination watchdog against infinite loops.
- **Dialect Integrity:** Official dialect and lesson packages downloaded over CDN/GitHub are verified via SHA-256 digests and strict schema validation before installation.
- **Input & XSS Defense:** Syntax overlays escape HTML entities, compiler scopes block `__proto__` / `constructor` / `prototype`, and suggestion forms strip URLs and unsafe payloads.

## Reporting a Vulnerability

Please report suspected security issues privately via **GitHub Security Advisories** (`https://github.com/ajilisaifeddine-lab/bayda-maghreb/security/advisories/new`) or open a minimal issue without sharing exploit payloads publicly.

- **Initial acknowledgment:** within 48 hours.
- **Fix & verification:** prioritized in the next patch release with automated regression tests.
