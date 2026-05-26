# GCN — Global Council of Nations

**Invite-only professional action network for global leaders across 7 sectors.**

## Core Features
- Council Rooms (with collaboration, meetings, AI assist — some AI features gracefully degraded)
- Living Solutions + Consensus Engine
- Events, VR Rooms, Direct Messaging
- Pulse AI (advanced briefing/chat/proactive — currently disabled without private Emergent LLM package)
- Enterprise Search (Typesense + Mongo fallback, facets, RBAC, personalization)
- Full Offline/PWA support (Service Worker v5 + sync queue)
- Strong security: RBAC, 2FA/passkeys, geo-blocking, IP auto-ban, CSRF, rate limiting, GDPR tools

## Tech Stack
- **Backend**: FastAPI + MongoDB (Motor) + Redis + Typesense
- **Frontend**: React 19 + Tailwind + Radix + react-i18next (33+ locales)
- **Real-time**: WebSocket (distributed via Redis) + SSE fallback
- **Deployment**: Docker Compose (test + prod with TLS), Kubernetes manifests

## Quick Start (Test Environment)
```bash
docker-compose -f docker-compose.test.yml up --build -d
# Frontend: http://localhost:3000
# API:      http://localhost:8001 (docs at /api/docs)
```

## Known Limitations (as of 2026-05)
- Pulse AI and Council Rooms AI are disabled (missing private `emergentintegrations` package)
- Production `docker-compose.yml` requires TLS certificates in `./certs/`
- Some admin analytics and presence features are partial/stubbed

See `memory/PRD.md` for original requirements and extensive change history.
See `docs/ARCHITECTURE.md` (if present) for deeper technical overview.

**Status**: Core platform production-viable. Many "100% complete" claims in historical audit reports refer to specific feature waves, not the entire system.
