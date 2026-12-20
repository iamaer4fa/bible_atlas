# Editorial CMS and content revisions

The editorial CMS adds a role-gated workflow for shared Bible Atlas content. It does not expose or grant access to personal study records.

## Roles

| Action | USER | EDITOR | ADMIN |
| --- | --- | --- | --- |
| Read public Bible Atlas content | Yes | Yes | Yes |
| Propose character, alias, relationship, genealogy, event, or place changes | No | Yes | Yes |
| Inspect own submitted revisions | No | Yes | Yes |
| Inspect all revision history | No | No | Yes |
| Approve, reject, or revert a content revision | No | No | Yes |
| View users and change roles/account status | No | No | Yes |
| Read another user's private study records | No | No | No |

These policies are enforced by Fastify route guards; hiding the Administration navigation is only a usability measure. State-changing admin requests must carry the configured frontend `Origin` and are rejected when Fetch Metadata identifies a cross-site request. Admin responses carry `Cache-Control: private, no-store`.

## Editorial workflow

The Administration page supports creating, updating, archiving, and restoring characters, aliases, relationships, genealogy edges, events, locations, event participants, and event-location links. Participant and location links can carry a verse-backed Scripture reference. A change requires a reason. `EDITOR` changes are saved as pending revisions and do not alter public content until an administrator approves them. Administrators may publish their own changes directly.

Relationship forms select source and target characters and resolve supporting Scripture references against the World English Bible. Parent relationships are directed from source (parent) to target (child); `parent` and `begotten_son` assertions cannot be bidirectional. Self-relations and duplicate evidence entries are rejected. Duplicate records are protected by database uniqueness constraints.

Approving a relationship with Scripture evidence marks its relationship and evidence as verified/approved and adds an entry to the existing relationship review history. A relationship published without evidence remains pending. Genealogy assertions use the fixed `bible_atlas_editorial` source type and only become verified when they include a Scripture verse. Existing imported genealogy edges cannot be edited or archived through this interface; corrections are stored as distinct editorial assertions.

Character aliases, events, and locations are archived rather than deleted. Archiving a relationship or genealogy assertion changes its review status to rejected, with the editorial action preserved in the revision history. Public default views omit archived characters, aliases, events, and places.

## Revision and audit records

`ContentRevision` stores the actor snapshot, entity type and ID, operation, reason, previous and proposed values, revision number, base published revision, and publication/review status. `ContentReviewDecision` stores each administrator approval or rejection. User role/account status changes are also recorded, without storing passwords, session tokens, or study-note data.

Approval uses a serializable transaction and checks that the current published revision and entity snapshot still match the proposal's base. A stale proposal must be rejected and resubmitted rather than overwriting newer content. Reverting a published correction creates a new revision; it does not rewrite or delete the original revision. Reverting a create archives the new record.

Revision actors and review actors have nullable foreign keys to the account table with `ON DELETE SET NULL`; their names remain in the revision/decision snapshot so the audit trail is still understandable if an account is later removed. Account deletion and its broader private-data retention policy are not implemented in this phase.

## API surface

All endpoints are under `/api/admin`:

- `GET /reference-data`, `GET /verses/lookup`: content selectors and verse resolution for editors/admins.
- `GET /content`, `GET /content/:entityType/:id`: find and inspect editable shared content.
- `POST /changes`: create an editorial proposal or publish an administrator change.
- `GET /revisions`, `GET /revisions/:id`: revision history; editors only see their own proposals.
- `POST /revisions/:id/approve`, `/reject`, `/revert`: administrator-only review and correction actions.
- `GET /users`, `PATCH /users/:id`: administrator-only account role and activation management. Deactivation revokes active sessions; the last active administrator cannot be demoted or deactivated.

The API never accepts an actor identity from the client. It derives the actor from the server-validated session.

## Migration and operations

`20261220_100000_editorial_cms` is additive: it adds archive timestamps, indexes, and new revision/decision tables without changing or deleting existing records. It has not been applied to a database as part of this code change. Before deployment, take a database backup and apply it with:

```sh
npm run db:migrate:deploy --workspace=src/server
```

Do not roll back by dropping the new tables after editorial changes have been recorded. Revert application code while retaining the additive schema, or prepare a reviewed export and recovery plan before any destructive cleanup.

To bootstrap the first ADMIN, use the verified-account operator procedure in [authentication.md](./authentication.md). Subsequent role grants should be made through the CMS so they enter the audit history.

## Scope note

This phase provides content metadata editing and Scripture evidence for relationships, genealogy edges, and event participant/place links. It does not yet add private study features, user exports/account deletion, or event-wide evidence independent of a participant/place link.
