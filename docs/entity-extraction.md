# Bible Atlas - Entity Extraction Methodology

## Overview

This document describes the methodology for extracting biblical characters, their mentions, and relationships from the Bible text. The process combines deterministic rule-based extraction with AI-assisted contextual analysis, all feeding into a human review pipeline.

## Extraction Pipeline Architecture

```
┌─────────────────┐
│  Bible Text     │
│  (WEB USFX)     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Text           │
│  Preprocessing  │
│  (USFX parse,   │
│   clean text,   │
│   context       │
│   windows)      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Seed Name      │
│  Dictionary     │
│  (~3000 names)  │
└────────┬────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌───────┐ ┌───────────┐
│ Rule- │ │ AI-Asst.  │
│ Based │ │ Extraction│
│ Pass  │ │ (Context) │
└───┬───┘ └─────┬─────┘
    │           │
    └─────┬─────┘
          ▼
┌─────────────────┐
│  Merge &        │
│  Deduplicate    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Review Queue   │
│  (Priority      │
│   ordered)      │
└────────┬────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌───────┐ ┌───────────┐
│ Auto- │ │ Human     │
│ Approve│ │ Review   │
└───────┘ └───────────┘
```

## Stage 1: Text Preprocessing

### USFX Parsing
- Parse each book's USFX file
- Extract clean text per verse (strip markers for search)
- Preserve formatted text (markers → HTML for display)
- Build context windows: target verse ±3 verses

### Output Per Verse
```json
{
  "verse_id": "uuid",
  "reference": "Gen 1:26",
  "clean_text": "And God said, Let us make man in our image...",
  "formatted_html": "And God said, Let us make man in our image...",
  "context_before": ["Gen 1:24", "Gen 1:25"],
  "context_after": ["Gen 1:27", "Gen 1:28"],
  "book": "Genesis",
  "chapter": 1,
  "verse": 26
}
```

## Stage 2: Seed Name Dictionary

### Source
- Compiled from public domain Bible dictionaries (ISBE, Smith's, Easton's, Strong's)
- ~3,000 unique biblical proper names
- Includes: persons, peoples, places, angels, deities
- Each entry: canonical name, variants, Strong's number, category

### Structure
```typescript
interface SeedName {
  canonical: string;           // "Abraham"
  variants: string[];          // ["Abram", "Abraham"]
  strongs: string;             // "H85"
  category: 'person' | 'place' | 'people' | 'angel' | 'deity' | 'unknown';
  gender?: 'M' | 'F' | 'unknown';
  testament: 'OT' | 'NT' | 'both';
  frequency_estimate: number;  // Rough mention count
}
```

### Normalization Rules
- Case-insensitive matching
- Handle punctuation: "Abraham," "Abraham." "Abraham;"
- Handle possessives: "Abraham's"
- Handle titles: "King David", "Apostle Paul" → match "David", "Paul"

## Stage 3: Rule-Based Extraction (High Precision)

### Algorithm
For each verse:
1. Tokenize clean text (preserve proper noun boundaries)
2. Match against seed dictionary (exact + fuzzy)
3. For each match, create CharacterMention proposal:
   - `mention_type`: 'explicit_name' or 'verified_alias'
   - `confidence`: 0.95-1.00
   - `extraction_method`: 'rule_based'
   - `review_status`: 'pending' (auto-approve later for high confidence)

### Patterns Matched
| Pattern | Example | Type |
|---------|---------|------|
| Bare name | "Adam" | explicit_name |
| Name + title | "King David" | explicit_name |
| Name + patronymic | "David son of Jesse" | explicit_name |
| Verified alias | "Abram" (for Abraham) | verified_alias |
| Pronoun + antecedent | "he" (context: Abraham) | contextual_reference |

### Pronoun Resolution (Limited)
- Only for unambiguous cases in same verse
- "And Abraham said, he..." → "he" = Abraham
- Confidence: 0.80, type: contextual_reference
- Flagged for review

### Output
```json
{
  "character_id": "uuid-or-temp",
  "verse_id": "uuid",
  "surface_form": "Abraham",
  "mention_type": "explicit_name",
  "confidence": 0.98,
  "extraction_method": "rule_based",
  "review_status": "pending",
  "notes": "Exact match from seed dictionary"
}
```

## Stage 4: AI-Assisted Extraction (High Recall)

### When Used
- Verses with no rule-based matches but likely references
- Pronoun resolution across verses
- Implicit references ("the prophet", "the king", "the woman")
- Disambiguation of shared names (which "John"?)

### Model Requirements
- Structured JSON output
- Context-aware (receives verse + ±3 context)
- Calibrated confidence scores
- "Unknown" option for uncertain cases

### Prompt Template
```
You are a biblical scholar identifying character mentions in Scripture.

VERSE CONTEXT:
[3 verses before]
TARGET VERSE: {verse_text}
[3 verses after]

KNOWN CHARACTERS IN THIS BOOK: {list}

TASK: Identify ALL character mentions in the target verse.
For each mention, provide:
1. surface_form: Exact text as it appears
2. character_canonical: Best-match canonical name (or "UNKNOWN")
3. mention_type: explicit_name | verified_alias | contextual_reference | interpretive_allusion
4. confidence: 0.00-1.00
5. reasoning: Brief explanation

RULES:
- Only identify mentions SUPPORTED by the provided context
- "He/him/his" = contextual_reference ONLY if antecedent clear in context
- Titles alone ("the king") = interpretive_allusion unless context identifies
- If uncertain, use "UNKNOWN" and low confidence
- Do not use external knowledge beyond provided context

OUTPUT FORMAT: JSON array of mentions
```

### Output Processing
- Parse JSON response
- Match character_canonical to existing BiblicalCharacter or create proposal
- Set `extraction_method`: 'ai_assisted'
- `review_status`: 'pending' (never auto-approve AI output)

### Confidence Calibration
- 0.90-1.00: Explicit names with clear context
- 0.70-0.89: Contextual references with strong antecedent
- 0.50-0.69: Interpretive allusions, ambiguous pronouns
- <0.50: Reject automatically

## Stage 5: Merge & Deduplicate

### Character Identity Resolution

**Exact Match**: surface_form matches canonical_name or verified alias → link to existing character

**Fuzzy Match**: Levenshtein distance ≤ 2, same context → propose merge for review

**New Character**: No match → create BiblicalCharacter proposal (data_status: 'draft')

### Mention Deduplication
- Same character_id + verse_id + surface_form → single mention
- Keep highest confidence
- Combine extraction_methods: 'hybrid' if both rule and AI agree

### Alias Discovery
- Track surface_forms per character
- Frequent variants → propose as CharacterAlias
- Cross-reference with seed dictionary

## Stage 6: Review Queue

### Priority Ordering
1. **Auto-approve**: rule_based, explicit_name, confidence ≥ 0.95
2. **Auto-approve**: rule_based, verified_alias, confidence ≥ 0.90
3. **High priority**: ai_assisted, explicit_name, confidence ≥ 0.85
4. **Medium priority**: contextual_reference, confidence ≥ 0.70
5. **Low priority**: interpretive_allusion, all confidence
6. **Reject auto**: confidence < 0.50

### Review Interface Data
```typescript
interface ReviewItem {
  mention_id: string;
  verse: {
    reference: string;
    text: string;
    context: string;
  };
  proposed_character: {
    id: string;
    canonical_name: string;
    aliases: string[];
  };
  mention: {
    surface_form: string;
    mention_type: string;
    confidence: number;
    extraction_method: string;
  };
  alternatives: Character[];  // Other possible matches
  actions: ['approve', 'reject', 'merge', 'split', 'defer'];
}
```

### Bulk Operations
- Approve all auto-approve tier
- Filter by book, character, mention_type
- Keyboard shortcuts for speed

## Relationship Extraction

### Stage 1: Explicit Statement Detection

**Patterns** (on clean text):
| Pattern | Relationship | Example |
|---------|-------------|---------|
| "X begat Y" | parent-child | "Adam begat Seth" |
| "Y son of X" | parent-child | "Seth son of Adam" |
| "X father of Y" | parent-child | "Abraham father of Isaac" |
| "X mother of Y" | parent-child | "Sarah mother of Isaac" |
| "X wife of Y" | spouse | "Sarah wife of Abraham" |
| "X husband of Y" | spouse | "Abraham husband of Sarah" |
| "X brother of Y" | sibling | "Aaron brother of Moses" |
| "X sister of Y" | sibling | "Miriam sister of Moses" |

**Implementation**: Regex patterns on verse text + context window

### Stage 2: Narrative Implication

**Patterns**:
- "X went to Y" + dialogue → encounter
- "X said to Y" → encounter
- "X king over Y" → ruler-subject
- "X served Y" → servant-master
- "X loved Y" → relational (friend/family/romantic)

**Confidence**: Lower (0.60-0.75), requires review

### Stage 3: Genealogical List Parsing

**Sources**: Genesis 5, 11; 1 Chronicles 1-9; Matthew 1; Luke 3; Ruth 4
**Method**: Structured parsing of "X, Y, Z" lists with "son of" formulas
**Output**: GenealogyEdge proposals (separate from CharacterRelationship)

### Stage 4: AI-Assisted Relationship Proposals

**Prompt**: Similar to mention extraction but for relationships
**Input**: Verse + context + known characters
**Output**: Proposed relationships with evidence verses

## Quality Metrics

### Target Metrics
| Metric | Target |
|--------|--------|
| Recall (explicit names) | >99% |
| Precision (explicit names) | >98% |
| Recall (all mention types) | >90% |
| Precision (all mention types) | >85% |
| Relationship evidence coverage | 100% (every relationship has verse) |
| Review throughput | >500 items/hour |

### Measurement
- Gold standard: Manually annotated sample (1000 verses)
- Regular evaluation against gold standard
- Track by book, testament, mention_type

## Incremental Processing

### Re-processing on Updates
1. New translation added → full re-extraction
2. Improved seed dictionary → incremental re-match
3. Better AI model → re-run AI pass on pending/low-confidence
4. Schema changes → migration script

### Change Detection
- Hash verse text + context
- Only re-process changed verses
- Preserve review decisions (reviewed_at timestamp)

## Tools and Libraries

### Rule-Based
- Custom TypeScript regex engine
- Seed dictionary as JSON/TS constants
- Fuzzy matching: fast-levenshtein or similar

### AI-Assisted
- Option A: Local model (Ollama + Llama/Mistral)
- Option B: API (OpenAI, Anthropic)
- Structured output: JSON schema validation
- Batch processing for cost efficiency

### Review Interface
- React-based admin panel
- Virtualized list for performance
- Keyboard-driven workflow

## Implementation Order

1. **Seed dictionary creation** (from public domain sources)
2. **USFX parser** → clean text + context windows
3. **Rule-based extractor** → CharacterMention proposals
4. **Review queue UI** → human validation
5. **Auto-approve logic** → populate verified mentions
6. **Relationship pattern extractor** → CharacterRelationship proposals
7. **Genealogy list parser** → GenealogyEdge proposals
8. **AI-assisted pass** (optional, for recall boost)
9. **Continuous evaluation** against gold standard

## Data Provenance

Every CharacterMention and RelationshipEvidence records:
- `extraction_method`: How it was found
- `confidence`: Score at extraction time
- `review_status`: Human validation state
- `reviewed_at` / `reviewed_by`: Audit trail
- `notes`: Reviewer comments

This ensures full traceability from Bible text → extraction → review → application display.