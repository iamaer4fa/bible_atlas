# Bible Atlas

An interactive Bible knowledge and exploration platform featuring the World English Bible (WEB) translation with comprehensive character profiles, relationship maps, genealogy trees, verse search, and multi-translation support.

![Bible Atlas](https://img.shields.io/badge/Bible-Atlas-blue?style=for-the-badge)
![Version](https://img.shields.io/badge/version-1.0.0-green)
![License](https://img.shields.io/badge/license-MIT-yellow)
![Docker](https://img.shields.io/badge/Docker-Ready-blue)

## Features

### 📖 Bible Explorer
- **Complete Protestant Canon**: 66 books (39 OT + 27 NT) with full chapter/verse navigation
- **Multi-Translation Support**: WEB (World English Bible) with extensible architecture for BSB, ASV, Brenton, OEB
- **Chapter Reading**: Clean, readable verse display with verse numbers in margin
- **Navigation**: Previous/Next chapter, Previous/Next book, chapter dropdown, translation selector
- **Verse Actions**: Copy verse, copy passage, share reference, verse context
- **Verse Notes on Hover**: Signed-in users see a private note pop up when hovering a highlighted verse that has a note attached. The popup is small by default so it does not hide surrounding verses, and it can be resized (drag the corner) and scrolled when the note is long.

### 🔍 Verse Search
- **Full-Text Search**: PostgreSQL `tsvector` + GIN index with `plainto_tsquery`
- **Filters**: By translation, testament (OT/NT), book, chapter
- **Results**: Paginated with highlighted matches

### 👥 Character Profiles
- **301 Biblical Characters**: Browse and search the complete seeded directory
- **Comprehensive Data**: Biography, aliases, explicit verse mentions (30+ for Adam)
- **Relationships**: 187 verified relationships (spouse, parent, sibling, mentor, enemy, etc.)
- **Genealogy**: Genesis 5 line (Adam → Noah) + Abraham line
- **Events**: Participation in key biblical events
- **Cross-References**: Clickable key scripture references navigate to Bible Explorer

### 🕸️ Relationship Maps
- **Interactive Graph**: Cytoscape.js force-directed graph
- **Bidirectional Navigation**: Character ↔ relationships ↔ characters
- **Evidence-Based**: Each relationship linked to verse evidence
- **Depth Control**: Configurable traversal depth (1-5)

### 🌳 Genealogy Explorer
- **D3.js Visualization**: Interactive tree with pan/zoom
- **Generational Display**: Color-coded by generation
- **Spouse Integration**: Shows marital connections
- **Verse References**: Each edge linked to source verse

### 📅 Biblical Events
- **Chronological Timeline**: 35+ major events
- **Participants**: Linked characters with roles
- **Locations**: Geographic context with confidence levels
- **Cross-References**: Verse evidence for each event

## Architecture

### Tech Stack
| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router |
| **Backend** | Fastify, TypeScript, Prisma ORM |
| **Database** | PostgreSQL 16 (Docker) |
| **Visualizations** | Cytoscape.js (graphs), D3.js (trees) |
| **Deployment** | Docker Compose |

### Project Structure
```
bible-visuals/
├── docker/
│   ├── docker-compose.yml      # Multi-container orchestration
│   ├── Dockerfile.client       # Nginx + React build
│   ├── Dockerfile.server       # Fastify API
│   └── init-scripts/           # DB extensions
├── src/
│   ├── client/                 # React frontend
│   │   ├── components/         # Reusable UI components
│   │   ├── pages/              # Route pages
│   │   └── lib/api.ts          # Type-safe API client
│   ├── server/                 # Fastify API
│   │   ├── routes/             # REST endpoints
│   │   ├── prisma/             # Schema & seeds
│   │   └── scripts/            # Import scripts
│   └── shared/                 # Shared types
├── docs/                       # Documentation
└── README.md
```

## Quick Start

### Prerequisites
- Docker & Docker Compose (Docker Desktop on Windows/Mac)
- Node.js >= 22 (only needed for the non-Docker dev path below)
- 4GB+ RAM recommended

### Start Application

**macOS / Linux:**
```bash
bash setup.sh
```

**Windows (PowerShell):**
```powershell
.\setup.ps1
```

To choose a PostgreSQL password, pass it as the first argument:
```bash
bash setup.sh your_postgres_password
```
```powershell
.\setup.ps1 your_postgres_password
```

To push changes, you can use this command:
`docker compose up -d --build --no-deps client api`

The setup script builds and starts the Docker services, installs dependencies, synchronizes the Prisma schema, imports the WEB Bible verses, seeds the character data, bootstraps the first administrator, and verifies the API is ready. The generated administrator login is displayed once during setup.

For account creation, email verification, and the first administrator setup, see [Getting started with a Bible Atlas account](docs/getting-started-users.md).

Character summaries, biographies, relationship and genealogy evidence, events, and curated explicit-mention references are seeded into PostgreSQL after the WEB verses are imported. The setup includes the 144,000 references in Revelation 7 and 14; keep future profile data in the seed scripts so it is included on new installations. Historical dates shown as approximate are estimates, and events without a supported calendar year remain undated.

The character-data seed also indexes unambiguous exact character-name occurrences across the WEB text, links directly stated parent relationships to their verse evidence, and records book-level Scripture appearances. Passage records are explicitly distinguished from dated historical events; only dates supported by the seed are shown. Name matching is conservative and does not claim to be an exhaustive concordance or resolve ambiguous names automatically.

### Access Points
| Service | URL | Port |
|---------|-----|------|
| **Frontend** | http://localhost:4000 | 4000 |
| **API** | http://localhost:4001 | 4001 |
| **PostgreSQL** | localhost:5433 | 5433 |
| **pgAdmin** | http://localhost:5050 | 5050 (profile: admin) |

### Default Credentials
- **PostgreSQL**: `bible_atlas` / (from .env)
- **pgAdmin**: `admin@bibleatlas.local` / (from .env)

### Platform Support
| Platform | Setup script | Notes |
|----------|--------------|-------|
| macOS | `bash setup.sh` | Fully compatible (bash + Docker Desktop). |
| Linux | `bash setup.sh` | Fully compatible (bash + Docker Engine/Compose). |
| Windows | `.\setup.ps1` | PowerShell equivalent of `setup.sh`. Requires Docker Desktop and Node.js >= 22. |

`setup.sh` and `setup.ps1` perform the same steps: start Docker services, install npm dependencies, sync the Prisma schema, import the WEB Bible verses, seed characters/relationships/events, bootstrap the first administrator, and verify the API is healthy.

For local development, `docker compose down -v` removes the containers and database volumes, permanently clearing the local database. It does not need `BETTER_AUTH_SECRET`; the secret is required only when starting the API, and the setup script generates one if missing. To reset and repopulate the database from the installation seeds, run `docker compose down -v` from `docker/`, then run `bash setup.sh [postgres_password]` (macOS/Linux) or `.\setup.ps1 [postgres_password]` (Windows) from the repository root. Do not use `-v` if you need to keep the current database contents.

## Development

### Run Locally (without Docker)
```bash
# Terminal 1 - Database
docker compose up -d postgres

# Terminal 2 - API
cd src/server
npm install
npx prisma migrate dev
npm run dev

# Terminal 3 - Client
cd src/client
npm install
npm run dev
```

### Database Commands
```bash
# Run migrations
cd src/server && npx prisma migrate dev

# Seed database
cd src/server && npx tsx prisma/seed.ts

# Import Bible (WEB)
cd src/server && npx tsx scripts/import-bible.ts

# Seed characters
cd src/server && npx tsx scripts/seed-characters.ts

# Populate mentions
cd src/server && npx tsx scripts/populate-mentions.ts
```

## API Endpoints

### Bible
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/translations` | List all translations |
| GET | `/api/books?translation=WEB` | List books (filter by testament) |
| GET | `/api/books/by-slug/:slug?translation=WEB` | Get book by abbreviation |
| GET | `/api/books/:id/chapters/:chapter?translation=WEB` | Get chapter with verses |
| GET | `/api/verses/:id?context=3` | Get verse with context |
| GET | `/api/search/verses?q=love&limit=50` | Full-text verse search |

### Characters
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/characters/search?q=david` | Search characters |
| GET | `/api/characters/:slug` | Get character profile |
| GET | `/api/characters/:id/mentions` | Explicit verse mentions |
| GET | `/api/characters/:id/relationships` | Relationships |
| GET | `/api/characters/:id/genealogy` | Genealogy tree |
| GET | `/api/characters/:id/events` | Event participation |

### Relationships
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/relationships/graph?center=:id&depth=2` | Cytoscape graph data |

### Events
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/events` | List all events |
| GET | `/api/events/:id` | Event details |

## Data Sources

### Bible Translation
- **World English Bible (WEB)**: Public Domain
- **Source**: https://ebible.org/eng-web/
- **Format**: USFX XML (imported via `scripts/import-bible.ts`)
- **Coverage**: 66 books, 31,098 verses

### Character Data
- **Seed Data**: Curated from biblical text with verse references
- **Relationships**: 187 verified connections with verse evidence
- **Genealogy**: Genesis 5 line + Abraham line
- **Mentions**: 139 explicit verse mentions across 10+ characters

## Extending Translations

To add a new translation:

1. **Add import script** in `src/server/scripts/import-{translation}.ts`
2. **Update schema** if new books/verses (canon profiles)
3. **Run import**: `npx tsx scripts/import-{translation}.ts`
4. **Validate**: Check book/chapter/verse counts

Supported formats: USFM, USX, plain text chapters

## Configuration

### Environment Variables (`docker/.env`)
```env
POSTGRES_DB=bible_atlas
POSTGRES_USER=bible_atlas
POSTGRES_PASSWORD=your_secure_password
JWT_SECRET=your_jwt_secret
DATABASE_URL=postgresql://user:pass@postgres:5432/bible_atlas
FRONTEND_URL=http://localhost:4000
VITE_API_URL=http://localhost:4001
PGADMIN_EMAIL=admin@bibleatlas.local
PGADMIN_PASSWORD=your_password
```

### Ports
- **Frontend**: 4000
- **API**: 4001
- **PostgreSQL**: 5433 (mapped from 5432)
- **pgAdmin**: 5050

## Testing

### Run Tests
```bash
# API tests
cd src/server && npm test

# Client tests
cd src/client && npm test
```

### Manual Verification Checklist
- [ ] Bible Explorer loads 66 books
- [ ] Genesis 1 displays 31 verses
- [ ] Chapter navigation (prev/next/book) works
- [ ] Translation selector switches editions
- [ ] Search "In the beginning" returns Genesis 1:1, John 1:1
- [ ] Character "Adam" shows 30 mentions, 6 relationships
- [ ] Jonah character exists and loads profile
- [ ] Relationship graph centers on David shows 9 connections
- [ ] Genealogy shows Adam → Noah (9 generations)
- [ ] Mobile layout responsive (test < 640px)

## Deployment

### Production Build
```bash
cd docker
docker compose -f docker-compose.yml build
docker compose up -d
```

### Reverse Proxy (Nginx Example)
```nginx
server {
    listen 80;
    server_name bibleatlas.example.com;
    
    location / {
        proxy_pass http://localhost:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /api/ {
        proxy_pass http://localhost:4001/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## License

MIT License - see LICENSE file for details.

## Credits

- **World English Bible**: Public Domain (ebible.org)
- **Cytoscape.js**: Graph visualization
- **D3.js**: Genealogy trees
- **Tailwind CSS**: Styling
- **Prisma**: Database ORM
- **Fastify**: Web framework

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## Support

For issues and feature requests, please use the GitHub issue tracker.
