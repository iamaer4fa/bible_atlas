# Personal study data foundation

The personal-study API stores notes and annotations separately from public Bible content. All study routes derive ownership from the authenticated session; client-supplied owner IDs are rejected by strict request schemas. Responses use `private, no-store`, and write operations require the trusted application origin.

## Passage identity

`CanonProfile`, `CanonicalBook`, and `CanonProfileBook` represent the canon and its ordered book identities. `VersificationScheme` identifies the numbering convention used by a translation. `BibleBookMapping` links a translation-specific book to those identities, while `BibleVerseAlignment` links translation-specific verses to canonical verses. Book and verse mappings default to `pending`; no existing verse coordinates are assumed to match across translations.

Passage selection is limited to one chapter in one translation. A private `StudyPassage` retains the source translation, book, verse IDs, and displayed reference alongside any canonical identity. Mapping outcomes are explicit:

- `resolved`: every source verse has one verified, exact, consecutive canonical alignment.
- `pending`: the book mapping is pending or one or more verse alignments have not been reviewed.
- `ambiguous`: competing, disputed, merged, partial, inconsistent, or non-consecutive mappings prevent a safe resolution.
- `unmapped`: no usable canonical book mapping exists or a mapping was rejected.

The foundation migration intentionally does not seed mappings from book order or equal verse numbers. Editors and administrators can review book identities and verse alignments in **Administration → Passage mappings**. The interface leaves target verses unselected, records a source and review explanation, and keeps each assertion's status and reviewer. Only administrators can mark mappings verified, and verse alignments cannot be verified until their book mapping is verified. No imported cross-translation mappings are presumed accurate or automatically verified; until source-backed assertions are entered and reviewed, study references retain their original translation context and report that they are unresolved.

The review API is restricted to EDITOR and ADMIN sessions: `GET /api/admin/passage-mappings`, `PUT /api/admin/passage-mappings/:bibleBookId`, `GET /api/admin/passage-mappings/verses`, `PUT /api/admin/passage-mappings/verses/:bibleVerseId`, and `PUT /api/admin/passage-mappings/alignments/:alignmentId`. Mutations require the trusted application origin. The server verifies canon-profile/book/scheme consistency and refuses to verify verse alignments until the parent book mapping is verified. Rejected assertions remain recorded but are ignored when resolving a passage.

## Private API

- `GET /api/study/annotations?bibleBookId=...&chapterNumber=...` returns the signed-in user's annotations for a displayed chapter.
- `/api/study/notes` supports listing, creating, editing, and deleting plain-text notes. Notes may be standalone or reference multiple passages.
- `/api/study/highlights` supports listing, creating/updating by passage, and deleting highlights. Colors are limited to the supported palette.
- `/api/study/bookmarks` supports listing, creating/updating, and deleting bookmarks independently of highlights.
- `/api/study/notebooks` supports creating, renaming, and deleting private notebooks. Deleting a notebook detaches its notes rather than deleting them.
- `/api/study/tags` supports creating and deleting private tags; note updates manage tag associations.
- `/api/study/progress` reads and updates per-user reading progress without changing Bible content.
- `GET /api/study/export` downloads the current user's study records as JSON, including original passage references and resolution state but not duplicated Bible text or authentication secrets.
- `DELETE /api/auth/account` permanently deletes the current user's account and owned study records after password and explicit phrase confirmation. Related editorial audit records remain, with the account relation detached and the recorded actor name preserved.

Every query and mutation filters by the session-derived user ID. Composite foreign keys also prevent notes, passages, tags, or highlights from being connected across users. Administrators and editors receive no additional access to study records.

The study foundation migration is applied to the development database and verified up to date. It is additive and does not alter existing Bible records. Before rolling it back or deploying to another environment, take a database backup and test restoration to an isolated database; dropping the study tables would permanently delete private records. The current setup bootstraps the existing schema with `prisma db push` because migration history does not contain a complete initial-schema migration, so fresh-environment rollout requires a reviewed baseline strategy rather than blindly running migrations against an empty database.

The reader supports verse-range notes, highlights, bookmarks, and chapter completion. The My Study page supports browsing and managing those records, notebooks, and tags, plus export and account deletion. Account deletion cascades through private records. Editorial revision and review records remain with actor references detached; mapping rows retain their current source, status, and explanation while the reviewer relation is set to null. Mapping changes do not yet have a separate immutable revision history. No production rollout or cross-translation mapping population has been performed.
