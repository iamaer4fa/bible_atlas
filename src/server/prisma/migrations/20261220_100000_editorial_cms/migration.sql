CREATE TYPE "content_revision_status" AS ENUM ('pending', 'published', 'rejected');
CREATE TYPE "content_revision_operation" AS ENUM (
    'create',
    'update',
    'archive',
    'restore',
    'revert',
    'role_change',
    'deactivate',
    'reactivate'
);
CREATE TYPE "content_review_decision_type" AS ENUM ('approve', 'reject');

ALTER TABLE "character_alias"
    ADD COLUMN "archived_at" TIMESTAMP(3);

ALTER TABLE "biblical_event"
    ADD COLUMN "archived_at" TIMESTAMP(3);

ALTER TABLE "biblical_location"
    ADD COLUMN "archived_at" TIMESTAMP(3);

ALTER TABLE "event_participant"
    ADD COLUMN "verse_id" TEXT,
    ADD COLUMN "archived_at" TIMESTAMP(3);

ALTER TABLE "event_location"
    ADD COLUMN "verse_id" TEXT,
    ADD COLUMN "archived_at" TIMESTAMP(3);

CREATE INDEX "character_alias_archived_at_idx" ON "character_alias"("archived_at");
CREATE INDEX "biblical_event_archived_at_idx" ON "biblical_event"("archived_at");
CREATE INDEX "biblical_location_archived_at_idx" ON "biblical_location"("archived_at");
CREATE INDEX "event_participant_verse_id_idx" ON "event_participant"("verse_id");
CREATE INDEX "event_participant_archived_at_idx" ON "event_participant"("archived_at");
CREATE INDEX "event_location_verse_id_idx" ON "event_location"("verse_id");
CREATE INDEX "event_location_archived_at_idx" ON "event_location"("archived_at");

CREATE TABLE "content_revision" (
    "id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "revision_number" INTEGER NOT NULL,
    "base_revision_number" INTEGER NOT NULL DEFAULT 0,
    "operation" "content_revision_operation" NOT NULL,
    "status" "content_revision_status" NOT NULL DEFAULT 'pending',
    "previous_values" JSONB,
    "new_values" JSONB NOT NULL,
    "change_reason" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "actor_name" TEXT NOT NULL,
    "reverts_revision_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "content_revision_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "content_review_decision" (
    "id" TEXT NOT NULL,
    "revision_id" TEXT NOT NULL,
    "decision" "content_review_decision_type" NOT NULL,
    "actor_user_id" TEXT,
    "actor_name" TEXT NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "content_review_decision_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "content_revision_entity_type_entity_id_revision_number_key"
    ON "content_revision"("entity_type", "entity_id", "revision_number");
CREATE INDEX "content_revision_status_created_at_idx"
    ON "content_revision"("status", "created_at");
CREATE INDEX "content_revision_entity_type_entity_id_created_at_idx"
    ON "content_revision"("entity_type", "entity_id", "created_at");
CREATE INDEX "content_revision_actor_user_id_created_at_idx"
    ON "content_revision"("actor_user_id", "created_at");
CREATE INDEX "content_review_decision_revision_id_created_at_idx"
    ON "content_review_decision"("revision_id", "created_at");
CREATE INDEX "content_review_decision_actor_user_id_created_at_idx"
    ON "content_review_decision"("actor_user_id", "created_at");

ALTER TABLE "content_revision"
    ADD CONSTRAINT "content_revision_actor_user_id_fkey"
    FOREIGN KEY ("actor_user_id") REFERENCES "auth_user"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_revision"
    ADD CONSTRAINT "content_revision_reverts_revision_id_fkey"
    FOREIGN KEY ("reverts_revision_id") REFERENCES "content_revision"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "content_review_decision"
    ADD CONSTRAINT "content_review_decision_revision_id_fkey"
    FOREIGN KEY ("revision_id") REFERENCES "content_revision"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "content_review_decision"
    ADD CONSTRAINT "content_review_decision_actor_user_id_fkey"
    FOREIGN KEY ("actor_user_id") REFERENCES "auth_user"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "event_participant"
    ADD CONSTRAINT "event_participant_verse_id_fkey"
    FOREIGN KEY ("verse_id") REFERENCES "bible_verse"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "event_location"
    ADD CONSTRAINT "event_location_verse_id_fkey"
    FOREIGN KEY ("verse_id") REFERENCES "bible_verse"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
