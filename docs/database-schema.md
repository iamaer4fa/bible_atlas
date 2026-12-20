# Bible Atlas - Database Schema

## Overview

This document describes the complete database schema for Bible Atlas, designed to support the full Bible text, character identity resolution, mentions, relationships, genealogy, events, and geography.

## Entity Relationship Diagram

```
BibleTranslation (1) ──────< (N) BibleBook
BibleBook (1) ────────────< (N) BibleVerse
BibleTranslation (1) ─────< (N) BibleVerse

BiblicalCharacter (1) ────< (N) CharacterAlias
BiblicalCharacter (1) ────< (N) CharacterMention >──── (1) BibleVerse
BiblicalCharacter (1) ────< (N) CharacterRelationship (source)
BiblicalCharacter (1) ────< (N) CharacterRelationship (target)
BiblicalCharacter (1) ────< (N) EventParticipant >──── (1) BiblicalEvent
BiblicalCharacter (1) ────< (N) GenealogyEdge (parent)
BiblicalCharacter (1) ────< (N) GenealogyEdge (child)
BiblicalCharacter (1) ────< (N) GenealogyEdge (spouse)

CharacterRelationship (1) < (N) RelationshipEvidence > (1) BibleVerse

BiblicalEvent (1) ────────< (N) EventParticipant
BiblicalEvent (1) ────────< (N) EventLocation >──── (1) BiblicalLocation
```

## Table Definitions

### BibleTranslation
Stores metadata about each Bible translation.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| name | VARCHAR(255) | NOT NULL | Full translation name (e.g., "World English Bible") |
| abbreviation | VARCHAR(50) | NOT NULL, UNIQUE | Short code (e.g., "WEB") |
| language | VARCHAR(10) | NOT NULL, DEFAULT 'en' | ISO 639-1 language code |
| license | TEXT | NOT NULL | License text or summary |
| copyright_notice | TEXT | | Copyright information |
| source_uri | VARCHAR(500) | | Original source URL |
| import_version | VARCHAR(50) | | Version/timestamp of import |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Last update time |

### BibleBook
Canonical book information for each translation (supports different canons).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| translation_id | UUID | FK → BibleTranslation(id), NOT NULL | Translation this book belongs to |
| canonical_order | INTEGER | NOT NULL | Order in canon (1-66 for Protestant) |
| name | VARCHAR(100) | NOT NULL | Book name (e.g., "Genesis") |
| testament | VARCHAR(20) | NOT NULL, CHECK (testament IN ('OT', 'NT')) | Old or New Testament |
| chapter_count | INTEGER | NOT NULL | Number of chapters |
| canon_profile | VARCHAR(50) | NOT NULL, DEFAULT 'protestant' | Canon identifier |
| abbreviation | VARCHAR(10) | | Standard abbreviation (e.g., "Gen") |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |

**Indexes**: Unique(translation_id, canonical_order), Unique(translation_id, name)

### BibleVerse
Individual verse text with full reference.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| translation_id | UUID | FK → BibleTranslation(id), NOT NULL | Translation |
| book_id | UUID | FK → BibleBook(id), NOT NULL | Book |
| chapter_number | INTEGER | NOT NULL | Chapter number |
| verse_number | INTEGER | NOT NULL | Verse number |
| text | TEXT | NOT NULL | Verse text |
| source_metadata | JSONB | | Additional metadata (original formatting, etc.) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |

**Indexes**: 
- Unique(translation_id, book_id, chapter_number, verse_number)
- (translation_id, chapter_number, verse_number) for range queries
- GIN(text) for full-text search (with tsvector)

### BiblicalCharacter
Core character identity record.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| canonical_name | VARCHAR(255) | NOT NULL | Primary name (e.g., "Adam") |
| slug | VARCHAR(255) | NOT NULL, UNIQUE | URL-friendly identifier |
| description | TEXT | | Brief description/summary |
| character_category | VARCHAR(50) | NOT NULL | Category: human, divine, angelic, group, symbolic |
| biography | TEXT | | Extended biography with verse refs |
| data_status | VARCHAR(20) | NOT NULL, DEFAULT 'draft' | Status: draft, verified, disputed, merged |
| primary_translation_id | UUID | FK → BibleTranslation(id) | Primary translation for this character |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Last update time |

**Indexes**: (canonical_name), (slug), (character_category), (data_status)

### CharacterAlias
Alternative names, titles, and spellings for a character.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| character_id | UUID | FK → BiblicalCharacter(id), NOT NULL, ON DELETE CASCADE | Parent character |
| alias | VARCHAR(255) | NOT NULL | Alternative name (e.g., "Abram" for Abraham) |
| language | VARCHAR(10) | NOT NULL, DEFAULT 'en' | Language of alias |
| alias_type | VARCHAR(30) | NOT NULL | Type: birth_name, later_name, title, epithet, transliteration, variant_spelling |
| source_reference | VARCHAR(500) | | Verse reference where alias appears |
| is_primary | BOOLEAN | NOT NULL, DEFAULT false | Primary display name for context |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |

**Indexes**: (character_id), (alias), Unique(character_id, alias, language)

### CharacterMention
Links verses to character mentions with classification.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| character_id | UUID | FK → BiblicalCharacter(id), NOT NULL, ON DELETE CASCADE | Character mentioned |
| verse_id | UUID | FK → BibleVerse(id), NOT NULL, ON DELETE CASCADE | Verse containing mention |
| surface_form | VARCHAR(255) | NOT NULL | Exact text as it appears in verse |
| mention_type | VARCHAR(30) | NOT NULL | Type: explicit_name, verified_alias, contextual_reference, interpretive_allusion |
| confidence | DECIMAL(3,2) | NOT NULL, DEFAULT 1.00 | Confidence 0.00-1.00 |
| extraction_method | VARCHAR(30) | NOT NULL | Method: manual, rule_based, ai_assisted, hybrid |
| review_status | VARCHAR(20) | NOT NULL, DEFAULT 'pending' | Status: pending, approved, rejected, needs_review |
| notes | TEXT | | Reviewer notes |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |
| reviewed_at | TIMESTAMPTZ | | Review timestamp |
| reviewed_by | VARCHAR(100) | | Reviewer identifier |

**Indexes**: 
- Unique(character_id, verse_id, surface_form)
- (verse_id), (character_id), (mention_type), (review_status)
- Partial index for approved explicit mentions

### CharacterRelationship
Relationships between characters.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| source_character_id | UUID | FK → BiblicalCharacter(id), NOT NULL, ON DELETE CASCADE | Source character |
| target_character_id | UUID | FK → BiblicalCharacter(id), NOT NULL, ON DELETE CASCADE | Target character |
| relationship_type | VARCHAR(50) | NOT NULL | Type: parent, child, spouse, sibling, creator, created, friend, enemy, ruler, subject, encounter, companion, ancestor, descendant |
| relationship_direction | VARCHAR(20) | NOT NULL | Direction: unidirectional, bidirectional |
| evidence_status | VARCHAR(20) | NOT NULL, DEFAULT 'proposed' | Status: proposed, verified, disputed, rejected |
| review_status | relationship_review_status | NOT NULL, DEFAULT 'pending' | Editorial state: pending, verified, disputed, rejected |
| reviewed_by | TEXT | | Reviewer or migration provenance |
| reviewed_at | TIMESTAMP(3) | | Review timestamp |
| review_note | TEXT | | Reason for the current editorial state |
| description | TEXT | | Human-readable description |
| confidence | DECIMAL(3,2) | NOT NULL, DEFAULT 0.80 | Confidence score |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Last update time |

**Indexes**: 
- (source_character_id), (target_character_id)
- Unique(source_character_id, target_character_id, relationship_type)
- (relationship_type), (evidence_status), (review_status)

### RelationshipEvidence
Verse-level evidence supporting a relationship.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| relationship_id | UUID | FK → CharacterRelationship(id), NOT NULL, ON DELETE CASCADE | Parent relationship |
| verse_id | UUID | FK → BibleVerse(id), NOT NULL, ON DELETE CASCADE | Supporting verse |
| evidence_type | VARCHAR(30) | NOT NULL | Type: explicit_statement, narrative_implication, genealogical_record, title_reference, dialogue |
| supporting_note | TEXT | | Explanation of how verse supports relationship |
| extraction_method | VARCHAR(30) | NOT NULL | Method: manual, rule_based, ai_assisted |
| review_status | VARCHAR(20) | NOT NULL, DEFAULT 'pending' | Status: pending, approved, rejected |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |

**Indexes**: (relationship_id), (verse_id), (evidence_type), (review_status)

### GenealogyEdge
Explicit parent-child (and spouse) genealogical connections.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| parent_id | UUID | FK → BiblicalCharacter(id), NOT NULL, ON DELETE CASCADE | Parent character |
| child_id | UUID | FK → BiblicalCharacter(id), NOT NULL, ON DELETE CASCADE | Child character |
| spouse_id | UUID | FK → BiblicalCharacter(id), ON DELETE SET NULL | Other parent (if known) |
| source_type | VARCHAR(30) | NOT NULL | Source: genesis_5, genesis_11, luke_3, chronicles_1, ruth_4, matthew_1, other |
| review_status | relationship_review_status | NOT NULL, DEFAULT 'pending' | Editorial state |
| reviewed_by | TEXT | | Reviewer or migration provenance |
| reviewed_at | TIMESTAMP(3) | | Review timestamp |
| review_note | TEXT | | Reason for the current editorial state |
| verse_id | UUID | FK → BibleVerse(id), NOT NULL, ON DELETE CASCADE | Primary supporting verse |
| generation_number | INTEGER | | Generation from source ancestor (e.g., Adam=0) |
| confidence | DECIMAL(3,2) | NOT NULL, DEFAULT 0.90 | Confidence in this specific link |
| notes | TEXT | | Notes on variants, disputes, etc. |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |

**Indexes**: 
- (parent_id), (child_id), (spouse_id)
- Unique(parent_id, child_id, source_type)
- (source_type), (generation_number), (review_status)

### TheographicImport and TheographicRelationshipAssertion
Preserve each upstream Theographic snapshot and its parent assertions separately from reviewed Bible Atlas relationships. Imports are keyed by repository commit. Assertions retain exact source record IDs, original names/slugs, source fields, associated source verse IDs, raw assertion data, optional mapped character IDs, and review state. Identity reconciliation uses explicit source-ID mappings only; names and slugs are not automatic identity keys. New assertions remain pending and are never promoted to `CharacterRelationship` or `GenealogyEdge` automatically.

### RelationshipReviewDecision
Append-only decision history for review changes to a character relationship, genealogy edge, or imported Theographic assertion. Each decision records the new state, reviewer, reason, and timestamp. A database check constraint requires exactly one target per decision.

### BiblicalEvent
Major biblical events.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| name | VARCHAR(255) | NOT NULL | Event name (e.g., "The Fall", "The Flood") |
| description | TEXT | | Event description |
| chronology_start | INTEGER | | Approximate start year (negative for BC) |
| chronology_end | INTEGER | | Approximate end year |
| chronology_type | VARCHAR(30) | | Type: exact, approximate, biblical_relative, unknown |
| confidence | DECIMAL(3,2) | NOT NULL, DEFAULT 0.70 | Confidence in dating |
| notes | TEXT | | Notes on uncertainty, variants |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Last update time |

**Indexes**: (name), (chronology_start), (chronology_type)

### EventParticipant
Characters participating in events.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| event_id | UUID | FK → BiblicalEvent(id), NOT NULL, ON DELETE CASCADE | Event |
| character_id | UUID | FK → BiblicalCharacter(id), NOT NULL, ON DELETE CASCADE | Character |
| role | VARCHAR(50) | NOT NULL | Role: primary, secondary, witness, antagonist, narrator |
| evidence_reference | VARCHAR(500) | | Verse reference for participation |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |

**Indexes**: (event_id), (character_id), Unique(event_id, character_id, role)

### BiblicalLocation
Geographic locations.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| name | VARCHAR(255) | NOT NULL | Location name (e.g., "Garden of Eden") |
| description | TEXT | | Description |
| ancient_region | VARCHAR(100) | | Ancient region name |
| modern_identification | VARCHAR(255) | | Modern location if known |
| latitude | DECIMAL(10,7) | | Latitude (if known) |
| longitude | DECIMAL(10,7) | | Longitude (if known) |
| location_confidence | VARCHAR(20) | | Confidence: certain, probable, possible, symbolic, unknown |
| notes | TEXT | | Notes on identification uncertainty |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |

**Indexes**: (name), (ancient_region), (location_confidence)

### EventLocation
Events occurring at locations.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| event_id | UUID | FK → BiblicalEvent(id), NOT NULL, ON DELETE CASCADE | Event |
| location_id | UUID | FK → BiblicalLocation(id), NOT NULL, ON DELETE CASCADE | Location |
| evidence_reference | VARCHAR(500) | | Verse reference |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |

**Indexes**: (event_id), (location_id), Unique(event_id, location_id)

### AIGeneratedContent
Provenance tracking for AI-generated content.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default gen_random_uuid() | Unique identifier |
| content_type | VARCHAR(30) | NOT NULL | Type: biography, summary, explanation, relationship_description |
| entity_type | VARCHAR(30) | NOT NULL | Entity: character, event, relationship, location |
| entity_id | UUID | NOT NULL | Related entity ID |
| content | TEXT | NOT NULL | Generated content |
| supporting_verse_ids | UUID[] | NOT NULL | Array of verse IDs used as context |
| model_name | VARCHAR(100) | NOT NULL | Model used (e.g., "gpt-4", "claude-3") |
| model_version | VARCHAR(50) | | Model version |
| prompt_template | TEXT | | Prompt template used |
| generation_timestamp | TIMESTAMPTZ | NOT NULL, DEFAULT now() | When generated |
| review_status | VARCHAR(20) | NOT NULL, DEFAULT 'pending' | Status: pending, approved, rejected, edited |
| human_editor | VARCHAR(100) | | Editor who reviewed |
| review_notes | TEXT | | Review notes |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Record creation time |

**Indexes**: (entity_type, entity_id), (content_type), (review_status)

## Key Design Decisions

### 1. Translation-Specific Books
Books are scoped to translations to support different canons (Protestant, Catholic, Orthodox) without conflicts.

### 2. Mention Classification
Four-tier mention system distinguishes explicit names from interpretive connections, enabling precise filtering.

### 3. Relationship vs. Genealogy Separation
GenealogyEdge is distinct from CharacterRelationship to maintain clear distinction between:
- Biological/legal parent-child (genealogy)
- All other interactions (relationships)

### 4. Evidence-First Design
Every relationship and genealogical link requires verse-level evidence stored in dedicated evidence tables.

### 5. Review Workflow
Only explicitly reviewed relationships and genealogy edges are included in default graph/tree queries. Source assertions remain pending until an editor reviews them. Existing rows and evidence are retained when their review status changes.

### 6. AI Provenance
Complete audit trail for AI-generated content with verse citations and model tracking.

## Migration Strategy

Migrations are managed via Prisma Migrate with the following naming convention:
- `YYYYMMDDHHMMSS_description`

Initial migration: `20261217000000_initial_schema`