# pulse-itil-desk

**Modern, Offline-First, Clean-Room ITIL v4 Service Desk** — By **[Alain Rahal](https://alainrahal.github.io/)**

Zero-dependency ES Module incident & service-request workbench with automatic `P1`–`P4` SLA routing, immutable audit timelines, instant filtering, real-time backlog metrics, and RFC 4180 CSV export—designed with zero third-party trademarks or external trackers.

```mermaid
flowchart LR
  UI["ui/ (Strict CSP Service Desk)"] --> Engine["src/desk.js (ITIL v4 Core)"]
  CLI["src/cli.js (metrics / list / csv)"] --> Engine
  Tests["test/desk.test.js (node:test 5/5)"] --> Engine
```

## Quick Start
```bash
npm test
node src/cli.js metrics
node src/cli.js csv
```

To launch the offline dashboard, serve this directory locally and open `ui/index.html`.

## Design Boundaries
- Clean-room ITIL v4 implementation; no multi-user backend database or SSO gateway. See [DECISIONS.md](DECISIONS.md), [CHANGELOG.md](CHANGELOG.md), and [ROADMAP.md](ROADMAP.md).
