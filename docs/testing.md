# Bible Atlas - Testing Strategy

## Testing Pyramid

```
         /\
        /  \     E2E Tests (Critical user journeys)
       /----\
      /      \   Integration Tests (API + DB, Components)
     /--------\
    /          \ Unit Tests (Pure functions, utilities)
   /------------\
```

## Test Categories

### 1. Unit Tests (Target: >80% coverage)

**Backend (Vitest)**
- Pure functions: date parsing, text normalization, search ranking
- Prisma schema validation
- Zod schema validation
- Utility functions: slug generation, reference formatting
- Genealogy traversal algorithms (pure logic)

**Frontend (Vitest + React Testing Library)**
- Utility functions: date formatting, text truncation
- Custom hooks: useSearch, useCharacter, useGraph
- Components: VerseDisplay, CharacterCard, SearchInput
- Stores: character store, UI state store

### 2. Integration Tests

**Backend (Vitest + Testcontainers)**
- API endpoints with real PostgreSQL
- Database migrations
- Bible import pipeline
- Entity extraction pipeline
- Relationship inference
- Genealogy path finding
- Full-text search

**Frontend (Playwright)**
- Page rendering
- Navigation flows
- Component interactions
- Graph visualization interactions
- Responsive design

### 3. End-to-End Tests (Playwright)

**Critical User Journeys**
1. Search for "Adam" → Open profile → View mentions → Click verse → Read context
2. Open Adam profile → Click "Genealogy" → Expand to Noah → Click Noah → View profile
3. Open Relationship Map → Click Eve → View Eve profile → Return to Adam
4. Search verse text "in the beginning" → See Genesis 1:1 → Open chapter
5. Mobile: All above journeys on 375px viewport
6. Open Peter's Relationship Map → Increase connection depth → Confirm nodes
   remain distinct → Switch between rectangle and circle shapes and the
   available layouts

### 4. Data Quality Tests

**Automated Checks (Run after import)**
- Verse count per book matches expected
- All 66 books present
- No duplicate verse references
- All character mentions have valid verse_id
- All relationships have ≥1 evidence verse
- No circular genealogies
- All GenealogyEdges have valid verse_id
- Adam has >20 explicit mentions
- Jesus has >900 mentions

## Test Infrastructure

### Backend Test Setup

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
        statements: 80
      }
    },
    setupFiles: ['./test/setup.ts'],
    testTimeout: 30000
  }
});
```

```typescript
// test/setup.ts
import { beforeAll, afterAll, beforeEach } from 'vitest';
import { PrismaClient } from '@prisma/client';

// Test database (separate from dev)
const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || 
  'postgresql://test:test@localhost:5433/bible_atlas_test';

export const testPrisma = new PrismaClient({
  datasources: { db: { url: TEST_DATABASE_URL } }
});

beforeAll(async () => {
  // Run migrations on test DB
  await runMigrations(TEST_DATABASE_URL);
});

afterAll(async () => {
  await testPrisma.$disconnect();
});

beforeEach(async () => {
  // Clean tables in reverse dependency order
  await testPrisma.characterMention.deleteMany();
  await testPrisma.relationshipEvidence.deleteMany();
  await testPrisma.characterRelationship.deleteMany();
  await testPrisma.genealogyEdge.deleteMany();
  await testPrisma.eventParticipant.deleteMany();
  await testPrisma.eventLocation.deleteMany();
  await testPrisma.biblicalEvent.deleteMany();
  await testPrisma.biblicalLocation.deleteMany();
  await testPrisma.characterAlias.deleteMany();
  await testPrisma.biblicalCharacter.deleteMany();
  await testPrisma.bibleVerse.deleteMany();
  await testPrisma.bibleBook.deleteMany();
  await testPrisma.bibleTranslation.deleteMany();
});
```

### Frontend Test Setup

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.tsx'],
    setupFiles: ['./test/setup.ts'],
    globals: true
  }
});
```

```typescript
// test/setup.ts
import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock React Query
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(),
  QueryClient: vi.fn(),
  QueryClientProvider: ({ children }) => children
}));

// Mock React Router
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  useParams: () => ({}),
  useLocation: () => ({ pathname: '/' }),
  Link: ({ children, to }) => <a href={to}>{children}</a>
}));
```

## Test Data Fixtures

### Bible Test Data
```typescript
// test/fixtures/bible.ts
export const testVerses = [
  {
    book: 'Genesis',
    chapter: 1,
    verse: 1,
    text: 'In the beginning God created the heavens and the earth.'
  },
  {
    book: 'Genesis',
    chapter: 1,
    verse: 26,
    text: 'And God said, Let us make man in our image, after our likeness...'
  },
  {
    book: 'Genesis',
    chapter: 2,
    verse: 7,
    text: 'And the LORD God formed man of the dust of the ground...'
  },
  {
    book: 'Genesis',
    chapter: 3,
    verse: 6,
    text: 'And when the woman saw that the tree was good for food...'
  },
  {
    book: 'Luke',
    chapter: 3,
    verse: 38,
    text: '...the son of Enosh, the son of Seth, the son of Adam, the son of God.'
  }
];
```

### Character Test Data
```typescript
// test/fixtures/characters.ts
export const adam = {
  canonical_name: 'Adam',
  slug: 'adam',
  description: 'The first man created by God',
  character_category: 'human',
  biography: 'Adam was created by God from the dust of the ground...'
};

export const eve = {
  canonical_name: 'Eve',
  slug: 'eve',
  description: 'The first woman, wife of Adam',
  character_category: 'human'
};

export const god = {
  canonical_name: 'God',
  slug: 'god',
  description: 'The Creator',
  character_category: 'divine'
};
```

## Specific Test Cases

### Unit Tests

#### Genealogy Traversal
```typescript
// src/shared/utils/genealogy.test.ts
import { findAncestryPath, findDescendants, detectCycles } from './genealogy';

describe('Genealogy Traversal', () => {
  const edges = [
    { parent: 'Adam', child: 'Seth', source: 'genesis_5' },
    { parent: 'Seth', child: 'Enosh', source: 'genesis_5' },
    { parent: 'Enosh', child: 'Kenan', source: 'genesis_5' },
    // ... more edges
  ];

  test('findAncestryPath returns correct path', () => {
    const path = findAncestryPath(edges, 'Kenan', 'Adam');
    expect(path).toEqual(['Kenan', 'Enosh', 'Seth', 'Adam']);
  });

  test('detectCycles catches circular reference', () => {
    const cyclicEdges = [...edges, { parent: 'Kenan', child: 'Adam', source: 'genesis_5' }];
    expect(() => detectCycles(cyclicEdges)).toThrow('Cycle detected');
  });

  test('respects source_type boundary', () => {
    const mixedEdges = [
      ...edges,
      { parent: 'Abraham', child: 'Isaac', source: 'matthew_1' }
    ];
    const path = findAncestryPath(mixedEdges, 'Isaac', 'Adam', { sourceType: 'genesis_5' });
    expect(path).toBeNull(); // Different source
  });
});
```

#### Search Ranking
```typescript
// src/server/services/search.test.ts
import { rankSearchResults } from './search';

describe('Search Ranking', () => {
  test('exact phrase match ranks highest', () => {
    const results = [
      { text: 'In the beginning God created', reference: 'Gen 1:1' },
      { text: 'God created the heavens', reference: 'Gen 1:1' },
      { text: 'In the beginning was the Word', reference: 'John 1:1' }
    ];
    const ranked = rankSearchResults(results, '"In the beginning"');
    expect(ranked[0].reference).toBe('Gen 1:1');
  });

  test('book filter works', () => {
    // ...
  });
});
```

### Integration Tests

#### Bible Import
```typescript
// src/server/services/import-bible.test.ts
import { importBible } from './import-bible';
import { parseUSFX } from './parse-usfx';

describe('Bible Import Pipeline', () => {
  test('imports all 66 books', async () => {
    const result = await importBible('./test/fixtures/web_sample');
    expect(result.booksImported).toBe(66);
  });

  test('verse counts match expected', async () => {
    const result = await importBible('./test/fixtures/web_sample');
    expect(result.verseCounts.Genesis).toBe(1533);
    expect(result.verseCounts.Psalms).toBe(2461);
    // ... spot checks
  });

  test('idempotent - re-running updates not duplicates', async () => {
    await importBible('./test/fixtures/web_sample');
    const result = await importBible('./test/fixtures/web_sample');
    expect(result.versesInserted).toBe(0);
    expect(result.versesUpdated).toBeGreaterThan(0);
  });
});
```

#### API Endpoints
```typescript
// src/server/routes/characters.test.ts
import { buildApp } from '../app';

describe('Characters API', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  test('GET /api/characters/search?q=adam returns Adam', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/characters/search?q=adam'
    });
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.data[0].canonical_name).toBe('Adam');
  });

  test('GET /api/characters/:id/mentions returns explicit mentions', async () => {
    const adam = await prisma.biblicalCharacter.findUnique({ where: { slug: 'adam' } });
    const response = await app.inject({
      method: 'GET',
      url: `/api/characters/${adam.id}/mentions?type=explicit`
    });
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.data.length).toBeGreaterThan(20);
    body.data.forEach((m: any) => {
      expect(['explicit_name', 'verified_alias']).toContain(m.mention_type);
    });
  });
});
```

### E2E Tests

```typescript
// e2e/adam-journey.test.ts
import { test, expect } from '@playwright/test';

test.describe('Adam Character Journey', () => {
  test('Search Adam → Profile → Mentions → Verse Context', async ({ page }) => {
    await page.goto('http://localhost:4000');
    
    // Search
    await page.fill('[data-testid="search-input"]', 'Adam');
    await page.click('[data-testid="search-result-adam"]');
    
    // Profile
    await expect(page.locator('h1')).toContainText('Adam');
    await expect(page.locator('[data-testid="character-category"]')).toContainText('human');
    
    // Mentions tab
    await page.click('[data-testid="tab-mentions"]');
    await expect(page.locator('[data-testid="mention-row"]')).toHaveCountGreaterThan(20);
    
    // Click first mention
    const firstMention = page.locator('[data-testid="mention-row"]').first();
    await firstMention.click();
    
    // Verse context modal
    await expect(page.locator('[data-testid="verse-modal"]')).toBeVisible();
    await expect(page.locator('[data-testid="verse-text"]')).toContainText('Adam');
    await expect(page.locator('[data-testid="verse-reference"]')).toContainText('Genesis');
  });

  test('Genealogy: Adam → Noah → Click Noah', async ({ page }) => {
    await page.goto('http://localhost:4000/characters/adam');
    await page.click('[data-testid="tab-genealogy"]');
    
    // Expand to Noah
    await page.click('[data-testid="expand-seth"]');
    await page.click('[data-testid="expand-enosh"]');
    // ... continue to Noah
    await page.click('[data-testid="node-noah"]');
    
    // Should navigate to Noah profile
    await expect(page).toHaveURL(/\/characters\/noah/);
    await expect(page.locator('h1')).toContainText('Noah');
  });
});
```

## CI/CD Pipeline

### GitHub Actions (`.github/workflows/test.yml`)

```yaml
name: Test

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_DB: bible_atlas_test
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
        ports: ['5433:5432']
        options: >-
          --health-cmd "pg_isready -U test"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: cd src/server && npm ci
      - run: cd src/server && npm run test:coverage
        env:
          TEST_DATABASE_URL: postgresql://test:test@localhost:5433/bible_atlas_test
      - uses: codecov/codecov-action@v3

  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: cd src/client && npm ci
      - run: cd src/client && npm run test:coverage
      - uses: codecov/codecov-action@v3

  e2e-tests:
    runs-on: ubuntu-latest
    needs: [backend-tests, frontend-tests]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: cd docker && docker compose up -d
      - run: sleep 30 && curl -f http://localhost:4001/health
      - run: cd src/client && npm run test:e2e
        env:
          PLAYWRIGHT_BASE_URL: http://localhost:4000
```

## Test Commands

```bash
# Backend
cd src/server
npm run test              # Unit + integration
npm run test:watch        # Watch mode
npm run test:coverage     # With coverage report

# Frontend
cd src/client
npm run test              # Unit tests
npm run test:watch        # Watch mode
npm run test:coverage     # With coverage report
npm run test:e2e          # Playwright E2E

# All (from root)
npm run test:all
```

## Acceptance Test Checklist (MVP)

Run manually or via script before release:

- [ ] Adam searchable and profile loads
- [ ] Adam biography displays with verse refs
- [ ] Adam explicit mentions > 20, all clickable
- [ ] Adam relationships: Eve, Cain, Abel, Seth, God shown with evidence
- [ ] Adam genealogy: Expand to Noah (10 generations, Genesis 5)
- [ ] Adam genealogy: Luke 3 path to Jesus viewable
- [ ] Click any genealogy node → opens that character profile
- [ ] Relationship map: Adam center, connected nodes clickable
- [ ] Verse context modal opens correctly from mentions
- [ ] Bible explorer: Browse books → chapters → verses
- [ ] Bible search: "in the beginning" returns Gen 1:1, John 1:1
- [ ] Mobile responsive: All above on 375px width
- [ ] No console errors in browser
- [ ] API response times < 500ms for typical queries
- [ ] Database backup/restore works