# Personal study data foundation

The personal-study API stores notes and annotations separately from public Bible content. All study routes derive ownership from the authenticated session; client-supplied owner IDs are rejected by strict request schemas. Responses use `private, no-store`, and write operations require the trusted application origin.

## Passage identity

`CanonProfile`, `CanonicalBook`, and `CanonProfileBook` represent the canon and its ordered book identities. `VersificationScheme` identifies the numbering convention used by a translation. `BibleBookMapping` links a translation-specific book to those identities, while `BibleVerseAlignment` links translation-specific verses to canonical verses. Book and verse mappings default to `pending`; no existing verse coordinates are assumed to match across translations.

Passage selection is limited to one chapter in one translation. A private `StudyPassage` retains the source translation, book, verse IDs, and displayed reference alongside any canonical identity. Mapping outcomes are explicit:

- `resolved`: every source verse has one verified, exact, consecutive canonical alignment.
- `pending`: the book mapping is pending or one or more verse alignments have not been reviewed.
- `ambiguous`: competing, disputed, merged, partial, inconsistent, or non-consecutive mappings prevent a safe resolution.
- `unmapped`: no usable canonical book mapping exists or a mapping was rejected.

The foundation migration intentionally does not seed mappings from book order or equal verse numbers. The schema stores mapping provenance and reviewer identity, but an administrative mapping-review interface and reviewed mapping import are not included in this checkpoint. Until mappings are reviewed and populated, study references retain their original translation context and report that they are unresolved.

## Private API

- `GET /api/study/annotations?bibleBookId=...&chapterNumber=...` returns the signed-in user's annotations for a displayed chapter.
- `/api/study/notes` supports listing, creating, editing, and deleting plain-text notes. Notes may be standalone or reference multiple passages.
- `/api/study/highlights` supports listing, creating/updating by passage, and deleting highlights. Colors are limited to the supported palette.
- `/api/study/bookmarks` supports listing, creating/updating, and deleting bookmarks independently of highlights.
- `/api/study/notebooks` supports creating, renaming, and deleting private notebooks. Deleting a notebook detaches its notes rather than deleting them.
- `/api/study/tags` supports creating and deleting private tags; note updates manage tag associations.
- `/api/study/progress` reads and updates per-user reading progress without changing Bible content.

Every query and mutation filters by the session-derived user ID. Composite foreign keys also prevent notes, passages, tags, or highlights from being connected across users. Administrators and editors receive no additional access to study records.

The schema and migration are additive and do not alter existing Bible records. The migration has not been applied to any database. Before rolling it back after deployment, export or back up private study records; dropping the added study tables would otherwise permanently delete them. Reader UI integration, mapping review/import, user export, and account deletion/retention are separate follow-on work.
