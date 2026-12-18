# Bible Atlas - Genealogy Rules and Methodology

## Core Principles

### 1. Scripture as Sole Authority
Every genealogical connection must be explicitly supported by biblical text. No extra-biblical tradition, historical reconstruction, or scholarly hypothesis establishes a genealogical link in this system.

### 2. Source Preservation
Each biblical genealogy is preserved as a distinct source. We do not harmonize conflicting accounts into a single "consensus" genealogy.

### 3. Explicit Evidence Required
Parent-child relationships require direct biblical statement ("X begat Y", "son of X", genealogical lists). Narrative implication alone is insufficient for genealogical edges.

### 4. Uncertainty Acknowledged
Where scripture is silent, ambiguous, or contradictory, the system displays "Not established in biblical text" rather than inferring connections.

## Genealogical Source Types

### Primary Biblical Genealogies (Source Types)

| Source Type | Biblical Reference | Coverage | Characteristics |
|-------------|-------------------|----------|-----------------|
| `genesis_5` | Genesis 5:1-32 | Adam → Noah (10 generations) | Antediluvian patriarchs, lifespans, "begat" formula |
| `genesis_11` | Genesis 11:10-26 | Shem → Terah (9 generations) | Postdiluvian patriarchs, decreasing lifespans |
| `genesis_25_ishmael` | Genesis 25:12-18 | Ishmael's 12 sons | Tribal founders |
| `genesis_36` | Genesis 36 | Esau/Edomite chiefs | Tribal, not strictly linear |
| `genesis_46` | Genesis 46:8-27 | Jacob's 70 descendants | Clan heads, not all father-son |
| `numbers_1` | Numbers 1 | Census by tribe/family | Military-age males, tribal structure |
| `numbers_26` | Numbers 26 | Second census | Similar to Numbers 1 |
| `ruth_4` | Ruth 4:18-22 | Perez → David (10 generations) | Messianic line, abbreviated |
| `chronicles_1` | 1 Chronicles 1:1-54 | Adam → Edomite kings | Comprehensive, includes variants |
| `chronicles_2_9` | 1 Chronicles 2-9 | All tribes + Davidic line | Most detailed OT genealogy |
| `matthew_1` | Matthew 1:1-17 | Abraham → Jesus (42 generations) | Legal/royal line through Joseph, structured 3×14 |
| `luke_3` | Luke 3:23-38 | Jesus → Adam (77 generations) | Biological/universal line through Mary, includes Cainan |

### Source Type Enum (Database)
```sql
source_type VARCHAR(30) CHECK (source_type IN (
  'genesis_5', 'genesis_11', 'genesis_25_ishmael', 'genesis_36',
  'genesis_46', 'numbers_1', 'numbers_26', 'ruth_4',
  'chronicles_1', 'chronicles_2_9', 'matthew_1', 'luke_3', 'other'
))
```

## Relationship Rules

### Parent-Child Edge Creation

**Required Evidence (at least one):**
1. Explicit "X begat Y" or "X father of Y" statement
2. Genealogical list format "X, son of Y" in canonical genealogy
3. "Y son of X" in narrative with genealogical context
4. Tribal/clan headship with explicit father-son statement

**Insufficient Evidence:**
- Same tribe/clan without explicit father-son
- Narrative proximity alone
- Extra-biblical tradition
- "Descendant of" without generational specificity

### Spouse Relationships

**Required Evidence:**
- Explicit "X took Y as wife" or "Y wife of X"
- "X father of Z, Y mother of Z" in same context
- Genealogical formulas mentioning both parents

**Not Recorded:**
- Concubines without genealogical significance
- Wives unnamed in text
- Polygamous relationships without clear maternal lineage for children

### Generation Numbering

**Rules:**
- Generation 0 = Source ancestor (Adam for genesis_5, Abraham for matthew_1, Jesus for luke_3)
- Each parent-child edge increments by 1
- Skipped generations noted in `notes` field
- Different sources have independent generation numbering

**Example (genesis_5):**
```
Adam (gen 0)
  Seth (gen 1)
    Enosh (gen 2)
      Kenan (gen 3)
        ...
          Noah (gen 10)
```

## Handling Specific Issues

### 1. Multiple Genealogies for Same Line

**Problem**: Matthew 1 and Luke 3 give different genealogies for Jesus.

**Solution**: 
- Store as separate `source_type` edges
- Display as distinct views: "Matthew's Genealogy (Legal/Royal)" vs "Luke's Genealogy (Biological/Universal)"
- Do not merge or reconcile
- Allow user to toggle between sources

### 2. Cainan in Luke 3:36 (LXX) vs. Genesis 11 (MT)

**Problem**: Luke includes Cainan between Arphaxad and Shelah; Hebrew Genesis 11 omits him.

**Solution**:
- `luke_3` source includes: Arphaxad → Cainan → Shelah
- `genesis_11` source includes: Arphaxad → Shelah (direct)
- Both preserved with their source types
- UI shows "Luke 3 includes Cainan; Genesis 11 does not"
- Confidence: luke_3 edge = 0.95, genesis_11 edge = 0.95

### 3. Skipped Generations (Telescoping)

**Problem**: "Son of" can mean "descendant of" (e.g., "Jesus son of David").

**Solution**:
- Only create direct parent-child edges where text supports immediate generation
- For "son of David" in Messianic title context: create `relationship_type = 'ancestor'` not `genealogy_edge`
- Genealogy edges require generational specificity
- Note telescoping in `notes` when detected

### 4. Adoption and Legal vs. Biological

**Problem**: Joseph is legal father of Jesus; biological father is God/Holy Spirit.

**Solution**:
- `matthew_1`: Joseph → Jesus edge with `source_type = 'matthew_1'`, `notes = 'Legal/royal line through Joseph'`
- No biological father edge for Jesus in genealogy
- Divine paternity recorded as `relationship_type = 'creator'` in CharacterRelationship
- Virgin birth noted in event/bio, not genealogy

### 5. Levirate Marriage

**Problem**: Legal father ≠ biological father (e.g., Ruth/Boaz/Obed line).

**Solution**:
- Record biological father where text indicates (Boaz → Obed)
- Record legal father where text emphasizes legal line
- Note levirate context in `notes`
- Both edges can exist with different `source_type`

### 6. Maternal Genealogies

**Problem**: Bible primarily records paternal lines; maternal lines rare.

**Solution**:
- Only create maternal edges where explicitly stated ("mother of X")
- `spouse_id` on GenealogyEdge records other parent when known
- Do not infer maternal lines from paternal genealogies

### 7. Tribal/Clan Heads vs. Direct Father-Son

**Problem**: Genesis 46 lists "sons of Jacob" including grandsons.

**Solution**:
- Genesis 46 edges marked `source_type = 'genesis_46'`
- `notes = 'Clan head listing; may include grandsons'`
- Confidence reduced to 0.70 for non-direct links
- Cross-reference with explicit father-son statements elsewhere

### 8. Symbolic/Structured Numbers

**Problem**: Matthew's 3×14 structure may omit names for symmetry.

**Solution**:
- Record exactly as Matthew lists
- `notes = 'Matthew's structured genealogy; may omit generations for symmetry'`
- Compare with Chronicles/Luke for omitted names
- Do not "fill in" missing names

## Query and Traversal Rules

### Ancestor Traversal (Upward)

```sql
-- Recursive CTE for ancestors
WITH RECURSIVE ancestry AS (
  SELECT child_id, parent_id, 1 as depth, source_type, verse_id
  FROM genealogy_edge
  WHERE child_id = :start_id
  UNION ALL
  SELECT ge.child_id, ge.parent_id, a.depth + 1, ge.source_type, ge.verse_id
  FROM genealogy_edge ge
  JOIN ancestry a ON ge.child_id = a.parent_id
  WHERE a.depth < :max_depth
    AND ge.source_type = a.source_type  -- Stay within same source
)
SELECT * FROM ancestry;
```

**Rules:**
- Traverse within single `source_type` by default
- Option to show all sources with source labeling
- Cycle detection: max depth 100, visited set tracking
- Return path with all verse references

### Descendant Traversal (Downward)

```sql
-- Recursive CTE for descendants
WITH RECURSIVE descendants AS (
  SELECT parent_id, child_id, 1 as depth, source_type, verse_id, spouse_id
  FROM genealogy_edge
  WHERE parent_id = :start_id
  UNION ALL
  SELECT ge.parent_id, ge.child_id, d.depth + 1, ge.source_type, ge.verse_id, ge.spouse_id
  FROM genealogy_edge ge
  JOIN descendants d ON ge.parent_id = d.child_id
  WHERE d.depth < :max_depth
    AND ge.source_type = d.source_type
)
SELECT * FROM descendants;
```

**Rules:**
- Same source-type constraint by default
- Include spouse information for display
- Limit default depth to 10 generations
- Option to expand all sources

### Lineage Path Between Two Characters

**Algorithm:**
1. Find common sources where both characters appear
2. For each source, trace upward from both to common ancestor
3. If found in same source: return combined path
4. If only in different sources: return "No shared genealogical source"
5. Never construct cross-source paths automatically

**Example: Adam → Jesus**
- `genesis_5` + `genesis_11` + `ruth_4` + `chronicles` → David
- `matthew_1`: Abraham → Jesus (separate source)
- `luke_3`: Jesus → Adam (single complete source)
- Result: Show Luke 3 as complete path; show OT sources as partial paths to David

## Display Rules

### Genealogy Tree View

**Node Display:**
- Character name (canonical)
- Generation number (relative to root)
- Lifespan if known (from text)
- Click → character profile

**Edge Display:**
- Solid line: Direct parent-child (high confidence)
- Dashed line: Lower confidence / clan head listing
- Label: Source type (e.g., "Gen 5", "Luke 3")
- Hover: Verse reference popup

**Spouse Display:**
- Horizontal connection between spouses
- Children branch from couple
- Multiple spouses: separate branches

**Source Toggle:**
- Default: Single source (most complete for selected root)
- Multi-source: Color-coded by source_type
- Comparison mode: Side-by-side source views

### Text Alternative (Accessibility)

**Format:**
```
Genealogy: Luke 3 (Jesus → Adam)
Generation 0: Jesus
Generation 1: Joseph (legal father)
Generation 2: Heli
Generation 3: Matthat
...
Generation 76: Adam
Generation 77: God

Source: Luke 3:23-38
Note: This genealogy traces through Mary's line (universal/biological).
Matthew 1 provides a separate legal/royal line through Joseph.
```

### Missing/Unverified Lineage Display

**When no path exists:**
```
No genealogical connection established between [Character A] and [Character B] 
in the current biblical sources.

Available genealogical sources for [Character A]: [list]
Available genealogical sources for [Character B]: [list]

Would you like to:
- View [Character A]'s genealogy from [source]?
- View [Character B]'s genealogy from [source]?
- See all characters in [source] genealogy?
```

**Never display**: "Probably connected through...", "Tradition says...", "Scholars believe..."

## Validation Rules

### Database Constraints

```sql
-- No self-parenting
CHECK (parent_id != child_id)

-- No cycles (enforced by application logic + trigger)
-- Unique parent-child per source
UNIQUE (parent_id, child_id, source_type)

-- Spouse must be different from parent/child
CHECK (spouse_id IS NULL OR spouse_id NOT IN (parent_id, child_id))

-- Generation number consistency (when provided)
-- Child generation = Parent generation + 1 (within same source)
```

### Application-Level Validation

1. **Cycle Detection**: Before inserting edge, traverse upward from child; reject if parent found
2. **Generation Consistency**: Verify generation_number matches traversal depth
3. **Source Consistency**: Edges in same lineage should share source_type
4. **Verse Existence**: verse_id must reference valid BibleVerse
5. **Character Existence**: All character IDs must exist in BiblicalCharacter

## Import Procedures

### Genealogy Import from Structured Data

**Input Format (JSON):**
```json
{
  "source_type": "genesis_5",
  "edges": [
    {"parent": "Adam", "child": "Seth", "verse": "Gen 5:3", "generation": 1},
    {"parent": "Seth", "child": "Enosh", "verse": "Gen 5:6", "generation": 2}
  ]
}
```

**Process:**
1. Resolve character names to BiblicalCharacter IDs (with alias matching)
2. Verify verse references exist in BibleVerse
3. Check for cycles
4. Insert GenealogyEdge records
5. Generate import report with warnings

### Manual Review for Ambiguous Cases

**Cases requiring human review:**
- Multiple characters with same name in genealogy context
- "Son of" where generational distance unclear
- Maternal lines without explicit statement
- Variants between LXX/MT/SP manuscripts
- New Testament use of OT names (Jesus/Joshua, James/Jacob)

## Testing Requirements

### Unit Tests
- Cycle detection rejects circular edges
- Traversal respects source_type boundaries
- Generation numbering increments correctly
- Path finding returns correct verse references

### Integration Tests
- Adam → Noah path via genesis_5 (10 generations)
- Abraham → David via ruth_4 + chronicles
- Jesus → Adam via luke_3 (77 generations)
- Jesus → Abraham via matthew_1 (42 generations)
- No path between Matthew and Luke genealogies (different sources)

### Data Quality Tests
- All Genesis 5 names have BiblicalCharacter records
- All Luke 3 names have BiblicalCharacter records
- Every GenealogyEdge has valid verse_id
- No orphan edges (parent and child both exist)
- Confidence scores within 0.00-1.00 range