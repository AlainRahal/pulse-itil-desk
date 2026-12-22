# Changelog

## [1.0.0] - 2026-12-20
### Added
- Clean-room ITIL v4 Service Desk engine (`src/desk.js`) with `createTicket`, `transitionTicketStatus`, `filterTickets`, `computeDeskMetrics`, and `exportDeskCsv`
- Offline dark/emerald Web UI (`ui/index.html`, `ui/styles.css`, `ui/app.js`) with strict CSP (`connect-src 'none'`), live search/filtering, status transitions, metrics cards, and client-side CSV export
- CLI (`src/cli.js`), automated `node:test` suite (`6/6` passing), and GitHub Actions CI
