# GCN Architecture Overview

## High-Level
- **Backend**: FastAPI (modular: `core/`, `routes/`, `services/`)
  - Entry: `server.py` (thin orchestrator + lifespan)
  - DB: MongoDB via Motor (async), centralized in `core/database.py`
  - Caching / Rate limiting / Distributed WS: Redis
  - Search: Typesense (primary) + Mongo fallback
- **Frontend**: React 19 CRA + Craco
  - Heavy use of Radix UI, framer-motion, react-i18next
  - PWA + Offline support (IndexedDB queues + Service Worker)

## Key Subsystems
- **Auth & Security**: httpOnly cookies + CSRF double-submit, JWT (enforced min 32 chars), RBAC (`core/rbac.py`), 2FA/passkeys/webauthn, geo-blocking, IP auto-ban.
- **Real-time**: `core/websocket.py` (single ConnectionManager), `core/distributed_websocket.py` (Redis pub/sub), SSE fallback in `routes/sse.py`.
- **AI (Pulse + Council)**: Extensive implementation in `services/pulse/` and `routes/council_rooms_ai.py`. **Currently disabled** at runtime due to missing private `emergentintegrations` package. Health endpoint reports status.
- **Search**: Enterprise-grade (fuzzy, facets, personalization, RBAC audit logging) — see `README_SEARCH_SYSTEM.md`.
- **Offline**: Full queue + conflict resolution + performance optimizations (see EXECUTIVE_SUMMARY.md).

## Deployment
- Test: `docker-compose.test.yml` (no TLS)
- Prod: `docker-compose.yml` (requires `./certs/` for Mongo/Redis TLS)
- Kubernetes: `k8s/`

## Important Notes
- Many historical audit reports claim "100% complete". These refer to specific waves of work (2025–2026).
- The root README was previously a placeholder; it now contains accurate status.
- `docs/` directory was referenced in search documentation but did not exist until this audit remediation.

## Further Reading
- `memory/PRD.md` — Original requirements + change log
- `backend/server.py` + `core/` — Best starting points for code
- Individual `*_AUDIT_REPORT.md` and `*_IMPLEMENTATION_SUMMARY.md` files for feature history

Last updated: 2026-05-25 (post-audit remediation)
