# Bible Atlas — Personal Bible Study and Multi-User Architecture Review
**Objective**
Extend Bible Atlas into a multi-user personal Bible study companion while retaining its existing public biblical knowledge platform.
Local repository:
~/apps/bible_atlas
Existing technology stack:
    • React / Vite
    • Fastify
    • Prisma
    • PostgreSQL
    • Existing Bible translation and character datasets
    • Existing D3.js relationship visualizations Do not replace the existing technology stack unless a specific technical limitation justifies doing so.
**1. Application architecture**
Retain a modular monolithic architecture.
Organize functionality into three logically independent areas:
A. Public Bible Atlas
Accessible without authentication:
    • Bible reading
    • Bible translations
    • Characters
    • Relationships
    • Genealogy
    • Events
    • Biblical places
    • Maps and timelines
**B. My Study**
Requires authentication:
    • Personal notes
    • Passage highlights
    • Bookmarks
    • Study notebooks
    • Tags
    • Reading history and progress
    • Personal study collections All personal study records must be private by default.
**C. Administration**
Requires appropriate administrative permissions:
    • User and role management
    • Character management
    • Relationship management
    • Genealogy corrections
    • Event and place management
    • Scripture evidence management
    • Data review and approval
    • Content revision history
    • Audit logs Keep the public Bible data, private study data, and administrative records logically separated.
**2. User roles and authorization**
Introduce the following initial roles:
    • USER: personal study functionality.
    • EDITOR: authorized biblical content creation and correction.
    • ADMIN: user management, permissions, content approval, and application administration. Review whether a separate SUPER_ADMIN role is necessary. Do not introduce unnecessary role complexity.
*Requirements:*
    1. All permissions must be enforced by the Fastify backend.
    2. Do not rely on frontend visibility or hidden controls for authorization.
    3. Derive user ownership from the authenticated server-side session.
    4. Never accept owner IDs from the client as authorization evidence.
    5. A regular user must never access another user's private study data.
    6. An editor must not automatically have administrator privileges.
    7. An administrator must not automatically have access to every user's private study notes. Keep shared biblical content permissions separate from personal study permissions.
**3. Authentication and session management**
Review the existing dependencies and authentication architecture.
Choose between:
    • A mature self-hosted OIDC provider; or
    • A well-maintained application-managed authentication implementation using Argon2id. Do not build custom cryptography or an improvised authentication system.
Implement:
    • Account creation.
    • Login and logout.
    • Email verification.
    • Password recovery when application-managed authentication is selected.
    • Session restoration.
    • Session expiry and revocation.
    • Account deactivation and deletion. Use secure server-managed sessions and appropriate cookie protection.
Implement CSRF protections, rate limiting, secure cookie configuration, and appropriate login/recovery error handling.
Do not use localStorage for authentication tokens or private notes.
**4. Personal study database design**
Review the Prisma schema and implement additive migrations where necessary.
Consider these entities:
    • User
    • Session
    • StudyNote
    • StudyNotePassage
    • PassageHighlight
    • Bookmark
    • StudyTag
    • StudyNoteTag
    • StudyNotebook
    • ReadingProgress Requirements:
    1. Every personal study record must have explicit ownership.
    2. Notes must support standalone content and references to multiple passages.
    3. Users must be able to edit and delete their own notes.
    4. Highlights must support colors and passage ranges.
    5. Bookmarks must be independent of highlights.
    6. Reading progress must not modify shared Bible content.
    7. Add appropriate indexes, foreign keys, and uniqueness constraints.
    8. Store basic note content as plain text initially. Sanitize content if rich-text or Markdown rendering is introduced.
    9. Do not duplicate Bible text inside annotation records. Provide a user-specific annotation lookup when a chapter is opened.
**5. Cross-translation passage references**
Do not use translation-specific BibleVerse IDs as the sole identity of a personal annotation.
Review and implement a stable passage-reference model using:
    • Canon profile
    • Canonical book identity
    • Versification scheme
    • Chapter and verse range
    • Translation-specific verse alignment Create or extend a mapping mechanism that resolves canonical references to translation-specific verses.
Preserve the original passage context when a user creates a note or highlight.
Do not assume every translation has identical verse numbering. Clearly handle incomplete or ambiguous mappings.
**6. Editorial content management**
Build an administrative interface that allows authorized users to correct and add biblical data without directly modifying database records.
Include:
    • Character management
    • Alias and identity management
    • Relationship management
    • Parent-child relationship corrections
    • Event management
    • Place management
    • Scripture reference management For relationship corrections, allow the editor to:
    1. Select the source character.
    2. Select the relationship type.
    3. Select the related character.
    4. Add supporting Scripture references.
    5. Add a reason for the correction.
    6. Save the change.
    7. Submit for approval or publish, depending on permissions. Do not allow unsupported relationships to be silently marked as verified.
**7. Content audit and revision history**
Introduce a content audit/revision mechanism.
Record:
    • Entity type and entity ID.
    • User who performed the operation.
    • Operation type.
    • Previous values.
    • New values.
    • Change reason.
    • Timestamp.
    • Publication or review status. Preserve imported-source provenance and distinguish imported data from Bible Atlas editorial corrections.
Provide a way to inspect previous versions and safely revert a correction.
Avoid destructive deletion of referenced biblical records. Prefer archival or reversible status changes.
**8. Privacy, data portability, and backup**
Implement:
    • Private/no-store responses for personal study APIs.
    • No note bodies, passwords, or session tokens in application logs.
    • User export in JSON and/or Markdown.
    • Account deletion and data-retention handling.
    • Secure backups of private user records.
    • Restoration testing.
    • Protection against cross-user access through guessed or manipulated record IDs. Ensure administrative content exports do not inadvertently expose private user notes.
Define what happens to audit history when a user account is deleted.
**9. Frontend experience**
Create clear navigation areas:
    • Bible
    • Characters
    • Relationships
    • Genealogy
    • Events
    • My Study
    • Administration (authorized users only) Integrate notes and highlight actions into BibleReadingPage.tsx.
When viewing a passage, users should be able to:
    • Highlight a verse or passage.
    • Choose a highlight color.
    • Create a note.
    • Open existing notes.
    • Bookmark the passage.
    • View their previous annotations. Create a My Study dashboard with useful filters and search.
Keep administrative functions separate from the personal study interface.
**10. Implementation order**
Work incrementally:
    1. Audit current source code, API, Prisma models, and existing data.
    2. Produce a proposed modular architecture and database schema.
    3. Review authentication and RBAC choices.
    4. Implement authentication and authorization.
    5. Implement the administrative content-management and audit system.
    6. Implement personal notes, highlights, bookmarks, and reading progress.
    7. Implement the passage-reference and cross-translation mapping.
    8. Integrate the study features into the Bible reading UI.
    9. Implement export, account deletion, and privacy controls.
    10. Run security, data-integrity, and end-to-end tests.
**Important constraints**
    • Do not rewrite working modules unnecessarily.
    • Do not introduce microservices.
    • Do not introduce another database without a demonstrated need.
    • Do not expose private study data through public APIs.
    • Do not give administrators unrestricted access to personal notes.
    • Do not treat authentication as authorization.
    • Do not allow external dataset imports to overwrite manually reviewed corrections.
    • Do not implement collaborative sharing in the initial release.
**Required deliverables before implementation**
First provide:
    1. Existing architecture assessment.
    2. Proposed revised architecture.
    3. Prisma schema changes, including relationships between proposed models.
    4. API endpoint proposal.
    5. Role and permission matrix.
    6. Authentication approach and security considerations.
    7. Migration and rollback strategy.
    8. Incremental implementation plan. Identify which existing models can be reused, which require modification, and which new models are necessary.
Do not begin destructive migrations or broad refactoring before reviewing the proposed design.
