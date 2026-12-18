# Bible Atlas - Data Sources and Import Methodology

## Primary Bible Translation

### World English Bible (WEB)

**Selection Rationale:**
- **Public Domain**: No copyright restrictions, free to copy, distribute, and modify
- **Complete**: Covers all 66 books of the Protestant canon
- **Modern English**: Readable contemporary language
- **Digital Availability**: Available in multiple machine-readable formats (XML, JSON, plain text, SQL)
- **Community Verified**: Maintained by eBible.org with community corrections

**Source Details:**
- **Official Site**: https://ebible.org/Scriptures/web.zip
- **Format**: XML (OSIS), JSON, plain text, USFX (Unicode Standard Format Markers)
- **Version**: Current stable release
- **Language**: English
- **Canon**: Protestant 66-book canon (39 OT, 27 NT)

**License Verification:**
```
The World English Bible is Public Domain.
You may copy, publish, distribute, redistribute, sell, give away, 
quote, memorize, read publicly, broadcast, or use the World English Bible 
in any way you see fit.
```
Source: https://ebible.org/web/ - "The World English Bible is Public Domain."

**Import Format Choice: USFX (Unicode Standard Format Markers)**
- Industry standard for Bible translation interchange
- Preserves chapter/verse structure explicitly
- Handles poetic formatting, cross-references, footnotes
- Well-supported by parsing libraries
- Single file per book or combined

### Alternative Public Domain Translations (Future)

| Translation | Abbreviation | Status | Notes |
|-------------|--------------|--------|-------|
| King James Version | KJV | Public Domain (US) | 1769 Oxford edition |
| American Standard Version | ASV | Public Domain | 1901 edition |
| Young's Literal Translation | YLT | Public Domain | 1898 edition |
| Douay-Rheims 1899 | DRA | Public Domain | Catholic canon (73 books) |

**Note**: Each translation requires independent license verification before import.

## Bible Data Import Pipeline

### Phase 1: Raw Data Acquisition

```bash
# Download WEB USFX format
wget https://ebible.org/Scriptures/web_usfx.zip
unzip web_usfx.zip
# Results in 66 .usfx files (one per book)
```

### Phase 2: Parsing and Validation

**Parser Requirements:**
- Parse USFX markers: `\id`, `\c`, `\v`, `\p`, `\q`, `\qt`, `\f`, `\ft`, `\x`, `\em`, `\bd`, `\it`, `\sc`
- Extract book metadata from `\id` marker
- Validate chapter/verse sequence integrity
- Preserve formatting markers for rich display
- Handle cross-references (`\x` markers)
- Handle footnotes (`\f` + `\ft`)

**Validation Checks:**
1. All 66 books present
2. Chapter counts match canonical expectations
3. Verse counts within expected ranges per chapter
4. No duplicate verse references
5. No missing verses in sequence
6. Text encoding is valid UTF-8
7. Special characters properly handled

### Phase 3: Database Import

**Import Process:**
1. Create BibleTranslation record
2. For each book: create BibleBook record
3. For each verse: create BibleVerse record with:
   - Raw USFX text (preserved)
   - Clean text (markers stripped for search)
   - Formatted HTML (markers converted for display)
   - TSVECTOR for full-text search

**Idempotency:**
- Import script uses upsert (ON CONFLICT) on unique constraints
- Re-running import updates existing records
- Import version tracked in BibleTranslation.import_version

### Phase 4: Search Index Creation

**PostgreSQL Full-Text Search:**
```sql
-- Add tsvector column
ALTER TABLE bible_verse ADD COLUMN search_vector tsvector;

-- Create GIN index
CREATE INDEX idx_bible_verse_search ON bible_verse USING GIN(search_vector);

-- Trigger to update search_vector on insert/update
CREATE TRIGGER bible_verse_search_update
BEFORE INSERT OR UPDATE ON bible_verse
FOR EACH ROW EXECUTE FUNCTION tsvector_update_trigger();
```

**Search Features:**
- Exact phrase search
- Boolean operators (AND, OR, NOT)
- Prefix matching
- Ranking by relevance
- Filter by testament, book, chapter range

## Character Data Sources

### Primary Source: Biblical Text Itself

All character data originates from the Bible text through:
1. **Named Entity Recognition** on verse text
2. **Cross-reference analysis** (parallel passages)
3. **Genealogical records** (Genesis 5, 11; 1 Chronicles 1-9; Matthew 1; Luke 3)
4. **Title and role identification** (king, prophet, priest, apostle, etc.)

### Supplementary Reference Sources (For Validation Only)

| Source | Purpose | License |
|--------|---------|---------|
| International Standard Bible Encyclopedia (ISBE) | Historical context validation | Public Domain (1915 edition) |
| Smith's Bible Dictionary | Name meanings, cross-references | Public Domain |
| Strong's Concordance | Hebrew/Greek root mapping | Public Domain |
| Easton's Bible Dictionary | Supplementary articles | Public Domain |

**Important**: These are used ONLY for validation and enrichment suggestions. The Bible text remains the sole authoritative source for establishing facts.

### Character Categories

1. **human** - Human individuals (Adam, Abraham, David, Mary, Paul)
2. **divine** - God the Father, Jesus Christ, Holy Spirit
3. **angelic** - Named angels (Gabriel, Michael), groups (seraphim, cherubim)
4. **group** - Corporate entities (Israel, church, Pharisees, disciples)
5. **symbolic** - Figures in visions/parables (beast, woman of Revelation)

## Entity Extraction Methodology

### Stage 1: Rule-Based Extraction (High Precision)

**Patterns:**
- Proper nouns capitalized in verse text
- Known biblical names from curated seed list
- Genealogical formulas ("X begat Y", "son of Z")
- Title patterns ("King X", "Prophet Y", "Apostle Z")

**Tools:**
- Custom regex patterns for USFX text
- Seed list of ~3000 known biblical names
- Genealogical formula parsers

### Stage 2: AI-Assisted Extraction (High Recall)

**Model**: Local or API-based LLM with structured output
**Task**: Identify character mentions in context, resolve pronouns, detect implicit references
**Output**: Structured JSON with character_id, verse_id, surface_form, mention_type, confidence

**Prompt Design Principles:**
- Provide verse + surrounding context (3 verses before/after)
- Ask for explicit classification of mention_type
- Require confidence score
- Include "unknown" option for uncertain cases

### Stage 3: Human Review Pipeline

**Review Queue Prioritization:**
1. High-confidence explicit names → auto-approve
2. Verified aliases → auto-approve
3. Contextual references → human review
4. Interpretive allusions → human review
5. Low-confidence AI proposals → human review

**Review Interface Requirements:**
- Show verse in context
- Show proposed character match
- Allow accept/reject/merge/split
- Track reviewer and timestamp
- Support bulk operations

## Alias Resolution Strategy

### Alias Types

| Type | Examples | Confidence |
|------|----------|------------|
| birth_name | Abram → Abraham, Jacob → Israel | High |
| later_name | Saul → Paul, Simon → Peter | High |
| title | King David, Prophet Elijah, Apostle Paul | Medium |
| epithet | David son of Jesse, Jesus of Nazareth | Medium |
| transliteration | Elijah/Elias, Joshua/Jesus | High |
| variant_spelling | Coniah/Jeconiah/Jehoiachin | Medium |

### Resolution Rules

1. **Same character, different names**: One BiblicalCharacter record, multiple CharacterAlias records
2. **Different characters, same name**: Separate BiblicalCharacter records (e.g., multiple "Zechariah")
3. **Disambiguation**: Use context (book, time period, role) to distinguish
4. **Merge proposals**: Flagged for human review with evidence

## Genealogical Data Sources

### Primary Biblical Genealogies

| Source | Coverage | Type |
|--------|----------|------|
| Genesis 5 | Adam → Noah | Patriarchal (antidiluvian) |
| Genesis 11:10-26 | Shem → Abraham | Patriarchal (postdiluvian) |
| Genesis 25:12-18 | Ishmael's line | Tribal |
| Genesis 36 | Esau/Edom | Tribal |
| Genesis 46 | Jacob's sons → 70 descendants | Tribal |
| Numbers 1, 26 | Census genealogies | Tribal |
| Ruth 4:18-22 | Perez → David | Royal (Messianic) |
| 1 Chronicles 1-9 | Comprehensive | All tribes + royal |
| Matthew 1:1-17 | Abraham → Jesus (legal) | Royal (Joseph's line) |
| Luke 3:23-38 | Jesus → Adam (biological) | Universal (Mary's line) |

### Genealogy Import Rules

1. **Each genealogy treated as independent source** - Do not harmonize automatically
2. **Source_type field** tracks which biblical genealogy provides each link
3. **Variants preserved** - Different names, skipped generations, different paths
4. **Confidence per edge** - Not per entire genealogy
5. **Disputed links flagged** - e.g., Cainan in Luke 3:36 (LXX) vs. missing in MT Genesis 11

## Import Scripts Architecture

### Directory Structure
```
scripts/
├── import-bible.ts           # Main Bible import orchestration
├── parse-usfx.ts             # USFX parser
├── validate-bible.ts         # Validation checks
├── extract-entities.ts       # NER pipeline
├── resolve-aliases.ts        # Alias resolution
├── build-genealogies.ts      # Genealogy edge construction
├── review-queue.ts           # Review workflow utilities
└── dev-utils.ts              # Development helpers
```

### Import Orchestration (import-bible.ts)

```typescript
async function importBible() {
  // 1. Download/verify source
  // 2. Parse all books
  // 3. Validate completeness
  // 4. Create translation record
  // 5. Import books and verses (transactional)
  // 6. Build search indexes
  // 7. Generate import report
}
```

### Entity Extraction (extract-entities.ts)

```typescript
async function extractEntities() {
  // 1. Load seed name list
  // 2. Rule-based pass (exact matches)
  // 3. AI-assisted pass (contextual)
  // 4. Merge and deduplicate
  // 5. Populate review queue
}
```

## Data Quality Assurance

### Automated Checks

1. **Verse Count Verification**: Each book has expected verse count ±2%
2. **Character Coverage**: Every explicit name in seed list has at least one mention
3. **Relationship Evidence**: Every relationship has ≥1 verse reference
4. **Genealogy Connectivity**: No orphan nodes in primary genealogies
5. **No Circular Genealogies**: Cycle detection on parent-child edges

### Manual Spot Checks

1. **Adam**: All 30+ explicit mentions found
2. **Jesus**: All 900+ mentions found across Gospels/Epistles
3. **David**: Genealogy paths to Jesus (Matthew + Luke) complete
4. **Cross-references**: Parallel passages linked correctly

## Versioning and Updates

### Bible Translation Updates
- New import_version in BibleTranslation
- Diff against previous version
- Preserve character mentions (re-match verses)
- Flag changed verses for review

### Character Data Updates
- All changes tracked via updated_at
- Review_status changes logged
- AI-generated content versioned separately

### Migration Strategy
- Prisma migrations for schema changes
- Data migrations for content updates
- Rollback procedures documented

## Legal Compliance Checklist

For each translation added:
- [ ] License verified as public domain or compatible open license
- [ ] Source attribution preserved in database
- [ ] Copyright notice stored in BibleTranslation record
- [ ] No DRM or technical protection measures
- [ ] Redistribution rights confirmed
- [ ] Derivative work rights confirmed (for search index, formatted display)

**Current Status**: World English Bible ✓ All checks passed.