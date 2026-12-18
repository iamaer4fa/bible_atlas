# Bible Atlas - Build Log

## Project Initialization

**Date**: 2026-12-17
**Phase**: 0 - Environment and Architecture Inspection

### Environment Assessment

- **Working Directory**: `/home/allanregistos/apps/bible-visuals` (empty)
- **Node.js**: v22.23.5
- **npm**: 11.19.0
- **Python**: 3.12.3
- **Docker**: 29.1.3
- **Docker Compose**: 2.40.3
- **PostgreSQL**: 16.16 (running on host port 5432)
- **Existing Services**: 
  - Port 3000: Node.js server (Express)
  - Port 8080: Open-AudIT
  - Port 5432: Host PostgreSQL

### Architecture Decisions

1. **Port Allocation** (avoiding conflicts):
   - Frontend: 4000
   - API: 4001
   - PostgreSQL (container): 5433
   - pgAdmin: 5050

2. **Database Strategy**: 
   - Dedicated PostgreSQL container on port 5433
   - Avoids conflict with host PostgreSQL on 5432
   - Persistent volume for data

3. **Technology Stack Confirmed**:
   - Frontend: React 18 + TypeScript + Vite + Tailwind CSS
   - Backend: Fastify + TypeScript + Prisma ORM
   - Database: PostgreSQL 16 (containerized)
   - Visualization: Cytoscape.js (graphs) + D3.js (genealogy trees)
   - Deployment: Docker Compose

4. **Project Structure Created**:
   ```
   bible-visuals/
   ├── docs/                 # Documentation (6 files created)
   ├── src/
   │   ├── client/           # React frontend
   │   ├── server/           # Fastify backend
   │   └── shared/           # Shared types/utilities
   ├── scripts/              # Import/extraction scripts
   ├── db/
   │   ├── migrations/       # Prisma migrations
   │   └── seeds/            # Seed data
   └── docker/               # Docker configuration
   ```

### Documentation Created

1. `docs/architecture.md` - Overall architecture, tech stack, API design
2. `docs/database-schema.md` - Complete database schema with 14 tables
3. `docs/data-sources.md` - Bible translation sources (WEB), import pipeline
4. `docs/entity-extraction.md` - Character/relationship extraction methodology
5. `docs/genealogy-rules.md` - Genealogical source preservation rules
6. `docs/deployment.md` - Docker deployment, backup/restore, Cloudflare Tunnel
7. `docs/testing.md` - Testing strategy, unit/integration/E2E tests
8. `docs/build-log.md` - This file

---

## Next Steps (Phase 1: Database & Bible Foundation)

### Immediate Tasks

1. **Create Prisma Schema** (`src/server/prisma/schema.prisma`)
   - All 14 tables from database-schema.md
   - Proper indexes, constraints, relations

2. **Docker Configuration**
   - `docker/docker-compose.yml`
   - `docker/.env.example`
   - `docker/Dockerfile.server`
   - `docker/Dockerfile.client`
   - `docker/nginx.conf`
   - `docker/init-scripts/01-extensions.sql`

3. **Root Package.json** with workspace scripts

4. **Backend Package.json** with dependencies:
   - fastify, @prisma/client, prisma, zod
   - vitest, @types/node, typescript

5. **Frontend Package.json** with dependencies:
   - react, react-dom, react-router-dom
   - @tanstack/react-query, zustand
   - cytoscape, cytoscape-dagre, d3
   - tailwindcss, @headlessui/react
   - vite, typescript, vitest

6. **Initial Migration** (`prisma migrate dev --name initial_schema`)

7. **Bible Import Script** (`scripts/import-bible.ts`)
   - Download WEB USFX
   - Parse and validate
   - Import to database

8. **Seed Script** for Adam and core characters

---

## Phase 1 Deliverables Checklist

- [ ] Prisma schema complete and validated
- [ ] Docker Compose starts all services
- [ ] Database migration runs successfully
- [ ] Bible import script downloads and imports WEB
- [ ] All 66 books, 31,102 verses imported
- [ ] Full-text search working
- [ ] Basic API endpoints: /api/books, /api/verses, /api/search
- [ ] Adam character seeded with basic profile

---

## Notes

- Host PostgreSQL on 5432 is for other projects (NocoBase, etc.) - do not interfere
- Use containerized PostgreSQL on 5433 for Bible Atlas
- Cloudflare Tunnel can be configured later for external access
- All credentials in `.env` file, never committed
- `.env.example` provides template without real values