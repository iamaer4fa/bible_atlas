# Bible Atlas - Architecture Documentation

## Overview

Bible Atlas is an interactive Bible knowledge and exploration application that makes Scripture interconnected and explorable through visual character relationships, genealogies, events, and verse-level navigation.

## Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: React Query (TanStack Query) + Zustand
- **Routing**: React Router v6
- **Visualization**: 
  - Cytoscape.js for relationship graphs
  - D3.js for genealogy trees
- **UI Components**: Headless UI + custom components

### Backend
- **Runtime**: Node.js 22 with TypeScript
- **Framework**: Fastify
- **Database ORM**: Prisma
- **API Documentation**: OpenAPI/Swagger
- **Validation**: Zod

### Database
- **Primary**: PostgreSQL 16 (in Docker container on port 5433)
- **Migrations**: Prisma Migrate
- **Seeding**: Custom TypeScript scripts

### Infrastructure
- **Containerization**: Docker Compose
- **Reverse Proxy**: Nginx (in Docker)
- **Ports**:
  - Frontend: 4000
  - API: 4001
  - PostgreSQL: 5433
  - Nginx: 80/443 (optional)

## Project Structure

```
bible-visuals/
├── docker/
│   ├── docker-compose.yml
│   ├── Dockerfile.client
│   ├── Dockerfile.server
│   └── nginx.conf
├── docs/
│   ├── architecture.md
│   ├── database-schema.md
│   ├── data-sources.md
│   ├── entity-extraction.md
│   ├── genealogy-rules.md
│   ├── deployment.md
│   ├── testing.md
│   └── build-log.md
├── db/
│   ├── migrations/
│   └── seeds/
├── scripts/
│   ├── import-bible.ts
│   ├── extract-entities.ts
│   └── dev-utils.ts
├── src/
│   ├── client/                 # React frontend
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   ├── stores/
│   │   │   ├── utils/
│   │   │   ├── types/
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
│   │   └── tailwind.config.js
│   ├── server/                 # Fastify backend
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   ├── middleware/
│   │   │   ├── utils/
│   │   │   ├── types/
│   │   │   ├── app.ts
│   │   │   └── server.ts
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── prisma/
│   │       └── schema.prisma
│   └── shared/                 # Shared types and utilities
│       ├── types/
│       └── constants/
└── package.json                # Root package.json for workspace scripts
```

## Database Design

### Core Entities

1. **BibleTranslation** - Bible translation metadata
2. **BibleBook** - Canonical book information
3. **BibleVerse** - Individual verse text
4. **BiblicalCharacter** - Character identity records
5. **CharacterAlias** - Alternative names and titles
6. **CharacterMention** - Verse-to-character mention index
7. **CharacterRelationship** - Relationships between characters
8. **RelationshipEvidence** - Verse evidence for relationships
9. **BiblicalEvent** - Biblical events
10. **EventParticipant** - Characters in events
11. **BiblicalLocation** - Geographic locations
12. **EventLocation** - Events at locations
13. **GenealogyEdge** - Parent-child genealogical connections
14. **AIGeneratedContent** - AI-generated content with provenance

## Data Sources

### Primary Bible Translation
- **Translation**: World English Bible (WEB)
- **Status**: Public Domain
- **Source**: https://ebible.org/Scriptures/web.zip
- **License**: Public Domain - no restrictions
- **Canon**: Protestant 66-book canon

### Future Translations
- KJV (Public Domain)
- ASV (Public Domain)
- Others with verified open licenses

## API Design

### RESTful Endpoints

```
GET    /api/translations              # List translations
GET    /api/translations/:id          # Get translation details
GET    /api/books                     # List books (with translation filter)
GET    /api/books/:id                 # Get book details
GET    /api/books/:id/chapters        # List chapters
GET    /api/books/:id/chapters/:num   # Get chapter with verses
GET    /api/verses/:id                # Get verse with context
GET    /api/search/verses             # Search verse text
GET    /api/search/characters         # Search characters

GET    /api/characters                # List characters (paginated)
GET    /api/characters/:id            # Get character profile
GET    /api/characters/:id/mentions   # Get explicit mentions
GET    /api/characters/:id/relationships  # Get relationships
GET    /api/characters/:id/events     # Get events
GET    /api/characters/:id/genealogy  # Get genealogy data

GET    /api/events                    # List events
GET    /api/events/:id                # Get event details
GET    /api/events/:id/participants   # Get event participants

GET    /api/relationships/graph       # Get relationship graph data
GET    /api/genealogy/tree            # Get genealogy tree data
GET    /api/genealogy/path            # Get lineage path between two characters
```

## Visualization Architecture

### Relationship Graph (Cytoscape.js)
- Nodes: Characters, Events, Locations
- Edges: Relationships with types (family, encounter, authority, etc.)
- Features: Zoom, pan, depth expansion, filtering by type, rectangular or
  circular nodes, and hierarchical, circle, or grid layouts
- Node dimensions, label sizes, and layout spacing adapt to selected depth and
  visible graph size while preserving a readable minimum font size
- Responsive: Works on mobile with touch gestures

### Genealogy Tree (D3.js)
- Hierarchical tree layout
- Expandable/collapsible branches
- Spouse connections shown separately
- Clickable nodes → character profile
- Text-based alternative for accessibility

## Development Phases

### Phase 0: Environment & Architecture ✓
- Project structure created
- Architecture documented
- Docker environment planned

### Phase 1: Database & Bible Foundation
- Prisma schema implementation
- Bible importer for WEB translation
- Verse navigation and search

### Phase 2: Character Indexing
- Character directory
- Alias resolution
- Mention extraction pipeline
- Review workflow

### Phase 3: Character Profiles
- Character search
- Profile pages with all sections
- Clickable verse references

### Phase 4: Visual Exploration
- Relationship graph (Cytoscape.js)
- Genealogy tree (D3.js)
- Interactive navigation

### Phase 5: Events & Geography
- Event module
- Location data
- Character-event-location connections

### Phase 6: AI Assistant (Optional)
- Retrieval-grounded generation
- Verse citation requirement
- Uncertainty handling

### Phase 7: QA & Deployment
- Integration testing
- Docker deployment
- Backup/restore procedures

## Security Considerations

- No public database exposure
- API rate limiting
- Input validation with Zod
- CORS configuration
- Environment variables for secrets
- Read-only database user for frontend queries

## Performance Considerations

- Database indexes on verse lookup, character search, relationship traversal
- Pagination for large result sets
- React Query caching
- Lazy loading for visualization components
- Database connection pooling

## Accessibility

- Semantic HTML
- ARIA labels for visualizations
- Text alternatives for all graphs
- Keyboard navigation
- Color contrast compliance
- Screen reader support