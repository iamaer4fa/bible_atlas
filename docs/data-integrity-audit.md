# Relationship and Genealogy Data Integrity Audit

**Audit date:** 2026-12-20  
**Repository revision:** `b866462`  
**Database examined:** local Docker PostgreSQL; read-only queries only  
**Theographic revision:** `4886c5adb73e2237463cc35d3e97cb4a8614fabd`

## Executive summary

The reported `Jonah → Peter` edge is a character-identity collision, not a
valid relationship to the prophet Jonah. John 21:15 calls Simon Peter “Simon,
son of Jonah.” The current system resolves the name `Jonah` to the existing
Old Testament prophet record, then marks the inferred parent relationship as
verified. The verse identifies Peter's father by name; it does not identify him
as the prophet.

The same automated extraction has promoted unrelated names appearing in the
same verse or sentence into parent-child edges. The pre-change snapshot
contained 324 characters, 475 relationships (all marked verified), 422 of
which were typed `parent`, and 404 genealogy edges. This made the verification
label unreliable and meant the graph could not treat it as a dependable filter.

No database records or upstream Theographic files were changed during this
audit.

## Findings

### 1. Incorrect relationship evidence and identity resolution

Read-only inspection of the local database found:

| Stored edge | Stored evidence | Audit finding |
|---|---|---|
| Jonah → Peter (`parent`) | John 21:15 | The verse names Simon Peter's father as Jonah; it does not establish that the father is the prophet Jonah. The source identity is unresolved and must not map to the prophet. |
| God → Peter (`parent`) | Matthew 16:16 | Peter's answer calls Jesus the Son of God; it does not say Peter is God's child in a genealogical sense. |
| Simon the Zealot → Peter (`parent`) | Acts 1:13 | Both names occur in an apostle list; the verse does not state a parent-child relationship. |
| Thaddaeus → Andrew (`parent`) | Mark 3:18 | Both names occur in a list; the verse does not state a parent-child relationship. |

These are also present as genealogy edges with `source_type =
web_explicit_parentage`, so hiding a relationship in one view alone would not
correct the underlying data.

### 2. Extraction rule is not safe for relationship creation

`src/server/scripts/character-evidence.ts` first matches unique names and
aliases in a verse, then searches for broad relationship phrases between any
two matched names. The parent rule accepts `son of`/`daughter of` patterns
across a sentence. It does not parse who the phrase modifies, distinguish a
human father from a divine title, require a genealogical context, or resolve
namesakes. The seed then treats these generated assertions as verified. This
explains the four false edges above.

### 3. Verification and provenance are insufficient

- `CharacterRelationship.evidenceStatus` is an unconstrained string and
  imported/automatically inferred assertions are seeded as `verified`.
- Relationship evidence stores a verse and extraction method, but not a
  source assertion identity/version or an editorial decision history.
- `GenealogyEdge` stores a source label and optional verse, but has no
  verification/rejection state or source-record provenance.
- Several hand-authored relationships are also marked verified without
  evidence records reliably tied to actual verse rows.
- The frontend and APIs use the `verified` flag as a trust boundary even
  though the flag currently includes these false positives.

### 4. Import and reconciliation risks

- The Theographic submodule is present, pinned to
  `4886c5adb73e2237463cc35d3e97cb4a8614fabd`, and the repository already has a
  CC BY-SA 4.0 attribution document. The upstream checkout was not modified.
- Theographic JSON has stable record IDs and distinct person slugs (for
  example, the prophet Jonah is `jonah_1689`); it must not be joined to an
  existing character solely by a common display name.
- `src/server/scripts/import-theographic.ts` is not a safe reconciliation
  pipeline: it assumes source slugs equal Bible Atlas slugs, promotes imported
  character data to verified, and writes values not represented in the current
  Prisma model.
- `src/server/scripts/import-pipeline.ts` does not import relationship
  assertions. Its current name matching and prose-regex candidate extraction
  are not sufficient for identity-safe relationship imports, and its analysis
  backup discovery does not match the repository's nested backup directory.

### 5. Traversal and presentation gaps

- The relationship graph route fetches only verified relationship rows, but
  the data's verified state is not trustworthy. It emits edges repeatedly
  across BFS levels and has no explicit per-edge de-duplication.
- Genealogy traversal does not filter to reviewed edges and recurses without a
  visited set. Its path lookup selects an arbitrary parent when multiple
  sources/parents exist.
- The current source files for `RelationshipMapPage` and `GenealogyPage` return
  `null`; the screenshot therefore appears to come from a stale built client,
  not the current page source.
- The existing client-side `phase7-tests.ts` is a database integration-test
  draft in the frontend source tree, does not match the current Prisma schema,
  and is not a valid executable test suite.

## Safety and scope

The local database was running during the audit. Only `SELECT` queries were
used. No rows were deleted, overwritten, or updated. Existing database backups
were not restored or modified. Any corrective data change must preserve the
original assertion and evidence, record the reason and review decision, and
be recoverable.

## Phase 1 conclusion

The immediate root cause is established: broad name co-occurrence extraction
plus ambiguous-name resolution is converting textual mentions into verified
family relationships. Corrective work must disable that promotion, retain
source assertions separately from editorial decisions, and ensure the graph
only displays explicitly reviewed relationships.

## Implementation follow-up

The audit above is the original pre-change snapshot. The audit itself used
read-only database queries; the later implementation was applied only to the
local Docker database. No production database was accessed or changed.

### Phase 2 — pinned reference source

The Theographic submodule remains pinned at
`4886c5adb73e2237463cc35d3e97cb4a8614fabd`. Its upstream files were not edited.
The import records the exact source commit and includes CC BY-SA 4.0
attribution. Source assertions are stored separately from editorial
relationships and are never promoted to verified automatically.

### Phases 3–5 — reconciliation, schema, and review

- The importer uses exact Theographic record IDs and explicit curated mappings;
  it does not join people by display name. Prophet Jonah and Peter's father
  Jonas remain different source identities.
- The additive schema records source commits, source assertions, review status,
  and review decisions. Existing relationship and evidence rows are preserved.
- At the time of this original post-change audit, the local database retained
  475 character relationships and 404 genealogy edges. The known false parent
  assertions, including Jonah→Peter, remain stored with rejected status and
  their explanations.
- The initial Theographic import contains 1,785 pending parent assertions.
  Re-running the importer created no duplicate assertions.
- The latest exact-ID comparison resolves 19 local identities. Of 1,785 source
  assertions, 15 have both endpoints mapped, 49 are partially mapped, and
  1,721 have neither endpoint mapped. Eleven mapped assertions match existing
  parent relationships; the report explicitly excludes unresolved identities
  from comparison.

### Phase 6 — traversal and views

The relationship map defaults to verified direct edges and supports bounded
expansion, relationship-type filtering, and selected-edge evidence. Genealogy
defaults to verified edges, keeps source and review filters visible, and
supports a selected ancestral line that prompts when multiple parents exist.
The rejected-data inspection view can show Jonah→Peter as a rejected
assertion, but it is not presented as established genealogy. Genealogy
traversal now has explicit cycle protection, relationship de-duplication, and
depth enforcement. Lineage path search remains confined to one source.

### Phase 7 — validation and remaining limitations

Focused automated tests cover exact identity reconciliation, duplicate
assertions, missing verse metadata, conflicting parent cycles, invalid
mappings, genealogy direction/cycles/depth, and graph depth limits. Server
tests pass (15 tests) and client tests pass (5 tests). The Docker server and
client builds both succeed, resolving the original client TypeScript build
failure.

Live API checks confirmed that Peter's verified genealogy has no parent
edges, rejected review mode exposes the three rejected assertions without
changing their status, Noah's lineage to Adam is returned from the single
`genesis_5` source, and graph depth 6 is rejected. Imported source assertions
still need editorial review, and additional exact-ID mappings are necessary
before a meaningful dataset-wide comparison is possible.

### Focused relationship review — 2026-12-20

The local database was updated through the review CLI; source assertions and
original upstream data were not overwritten. Confirmed reversed or unsupported
God-, Moses-family-, and David-related assertions were rejected with reasons.
Nine direct Moses-family genealogy edges (Levi/Jochebed, Amram/Jochebed and
their children, and Moses/Gershom/Eliezer) have Scripture-based review
decisions. God → Jesus is categorized as Begotten Son, with John 3:16 added as
supporting evidence. The Theographic import was applied with exact-ID links;
all 1,785 source assertions remain pending, and no imported assertion was
auto-verified.

Current local counts are 485 character relationships (104 verified, 292
pending, 89 rejected) and 415 genealogy edges (41 verified, 369 pending, 5
rejected). These are a scoped review, not an individual review of all 324
characters; unresolved and unreviewed assertions remain hidden from verified-
only views.
