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
| `genesis_10` | Genesis 10:1 | Noah → Shem | Anchor into the post-Flood line |
| `genesis_11` | Genesis 11:10-26 | Shem → Terah (9 generations) | Postdiluvian patriarchs, decreasing lifespans |
| `genesis_25_ishmael` | Genesis 25:12-18 | Ishmael's 12 sons | Tribal founders |
| `genesis_36` | Genesis 36 | Esau/Edomite chiefs | Tribal, not strictly linear |
| `genesis_46` | Genesis 46:8-27 | Jacob's 70 descendants | Clan heads, not all father-son |
| `numbers_1` | Numbers 1 | Census by tribe/family | Military-age males, tribal structure |
| `numbers_26` | Numbers 26 | Second census | Similar to Numbers 1 |
| `ruth_4` | Ruth 4:18-22 | Perez → David (10 generations) | Messianic line, abbreviated |
| `chronicles_1` | 1 Chronicles 1:1-54 | Adam → Edomite kings | Comprehensive, includes variants |
| `chronicles_2_9` | 1 Chronicles 2-9 | All tribes + Davidic line | Most detailed OT genealogy |
| `matthew_1` | Matthew 1:1-17 | Abraham → Jesus | Structured list; interpretive claims about legal status are not inferred |
| `luke_3` | Luke 3:23-38 | Jesus → Adam and God in the textual list | Source-specific names and variants are preserved without harmonization |

`source_type` is stored as a string, not a database enum. Each imported or curated edge retains its source label; new source labels must be reviewed rather than silently harmonized.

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

**Problem**: Luke includes Cainan between Arphaxad and Shelah; the Masoretic text of Genesis 11 does not.

**Solution**:
- `luke_3` source includes: Arphaxad → Cainan → Shelah
- `genesis_11` source includes: Arphaxad → Shelah (direct)
- Both preserved with their source types
- UI keeps the Luke 3 and Genesis 11 edges in their separately labeled sources.
- Textual and interpretive questions remain notes for review; the importer does not harmonize the line.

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

### Ancestor and Descendant Traversal

The genealogy API traverses parent-child edges with a visited-node set and an
edge de-duplication set. The API defaults to verified edges, limits tree depth
to 20 (default 10), and does not add spouses as independent genealogy nodes.
The UI initially selects one source when available; users can explicitly select
all sources, in which case every edge retains its own source label.

`status=unverified` exposes pending and disputed edges, `status=rejected`
exposes rejected edges, and `status=all` is an explicit inspection mode. These
edges are labeled in the view and are not treated as established genealogy.
Genealogy path searches are restricted to one source at a time; when no source
is requested, candidate sources are searched separately rather than combined
into a synthetic lineage.

### Lineage Path Between Two Characters

**Algorithm:**
1. Select one source or enumerate the sources attached to either endpoint.
2. Search parent edges in that source with cycle protection.
3. Return a path only when every edge belongs to that same source.
4. Never construct cross-source paths automatically.

**Example: Adam → Jesus**
- `genesis_5` + `genesis_11` + `ruth_4` + `chronicles` → David
- `matthew_1`: Abraham → Jesus (separate source)
- `luke_3`: Jesus → Adam (single complete source)
- Result: Show Luke 3 as complete path; show OT sources as partial paths to David

## Display Rules

### Genealogy Tree View

The current interface is a hierarchical, nested parent-child list rather than
a force-directed network. It links each person to their profile and shows the
source, review state, and available verse reference on each edge. A spouse is
displayed only as optional edge metadata; no spouse relationship is inferred.
The initial status is verified-only, with explicit controls for inspecting
unverified or rejected records.

### Text Alternative (Accessibility)

**Format:**
```
Genealogy: Luke 3 (source-specific line)
Parent → child edges: [names and generation levels as recorded]
Source references: [verse reference on each edge]

Note: Do not label this line as Mary's or as biological/legal unless a separate
reviewed assertion and its evidence establish that interpretation.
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