-- CreateEnum
CREATE TYPE "passage_mapping_status" AS ENUM ('pending', 'verified', 'rejected', 'disputed', 'unmapped');

-- CreateEnum
CREATE TYPE "passage_resolution_status" AS ENUM ('resolved', 'pending', 'ambiguous', 'unmapped');

-- CreateEnum
CREATE TYPE "verse_alignment_type" AS ENUM ('exact', 'combined', 'partial');

-- CreateTable
CREATE TABLE "canon_profile" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "canon_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canonical_book" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "canonical_book_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canon_profile_book" (
    "canon_profile_id" TEXT NOT NULL,
    "canonical_book_id" TEXT NOT NULL,
    "canonical_order" INTEGER NOT NULL,

    CONSTRAINT "canon_profile_book_pkey" PRIMARY KEY ("canon_profile_id","canonical_book_id")
);

-- CreateTable
CREATE TABLE "versification_scheme" (
    "id" TEXT NOT NULL,
    "canon_profile_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "versification_scheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bible_book_mapping" (
    "id" TEXT NOT NULL,
    "bible_book_id" TEXT NOT NULL,
    "canon_profile_id" TEXT NOT NULL,
    "canonical_book_id" TEXT NOT NULL,
    "versification_scheme_id" TEXT NOT NULL,
    "status" "passage_mapping_status" NOT NULL DEFAULT 'pending',
    "source" TEXT,
    "review_note" TEXT,
    "reviewed_by" TEXT,
    "reviewed_at" TIMESTAMP(3),

    CONSTRAINT "bible_book_mapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canonical_verse" (
    "id" TEXT NOT NULL,
    "canon_profile_id" TEXT NOT NULL,
    "canonical_book_id" TEXT NOT NULL,
    "chapter_number" INTEGER NOT NULL,
    "verse_number" INTEGER NOT NULL,

    CONSTRAINT "canonical_verse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bible_verse_alignment" (
    "id" TEXT NOT NULL,
    "bible_verse_id" TEXT NOT NULL,
    "canonical_verse_id" TEXT NOT NULL,
    "status" "passage_mapping_status" NOT NULL DEFAULT 'pending',
    "alignment_type" "verse_alignment_type" NOT NULL DEFAULT 'exact',
    "source" TEXT,
    "review_note" TEXT,
    "reviewed_by" TEXT,
    "reviewed_at" TIMESTAMP(3),

    CONSTRAINT "bible_verse_alignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_passage" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "canon_profile_id" TEXT,
    "canonical_book_id" TEXT,
    "versification_scheme_id" TEXT,
    "canonical_start_verse_id" TEXT,
    "canonical_end_verse_id" TEXT,
    "source_translation_id" TEXT NOT NULL,
    "source_bible_book_id" TEXT NOT NULL,
    "source_start_verse_id" TEXT NOT NULL,
    "source_end_verse_id" TEXT NOT NULL,
    "chapter_number" INTEGER NOT NULL,
    "start_verse_number" INTEGER NOT NULL,
    "end_verse_number" INTEGER NOT NULL,
    "reference_label" TEXT NOT NULL,
    "resolution_status" "passage_resolution_status" NOT NULL DEFAULT 'unmapped',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "study_passage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_note" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "notebook_id" TEXT,
    "title" TEXT,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "study_note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_note_passage" (
    "user_id" TEXT NOT NULL,
    "note_id" TEXT NOT NULL,
    "passage_id" TEXT NOT NULL,

    CONSTRAINT "study_note_passage_pkey" PRIMARY KEY ("note_id","passage_id")
);

-- CreateTable
CREATE TABLE "passage_highlight" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "passage_id" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "passage_highlight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "passage_bookmark" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "passage_id" TEXT NOT NULL,
    "label" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "passage_bookmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_notebook" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "study_notebook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_tag" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "study_tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_note_tag" (
    "user_id" TEXT NOT NULL,
    "note_id" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL,

    CONSTRAINT "study_note_tag_pkey" PRIMARY KEY ("note_id","tag_id")
);

-- CreateTable
CREATE TABLE "reading_progress" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "source_translation_id" TEXT NOT NULL,
    "source_bible_book_id" TEXT NOT NULL,
    "last_read_verse_id" TEXT,
    "canon_profile_id" TEXT,
    "canonical_book_id" TEXT,
    "versification_scheme_id" TEXT,
    "chapter_number" INTEGER NOT NULL,
    "last_verse_number" INTEGER,
    "completed_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reading_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "canon_profile_book_canon_profile_id_canonical_order_key" ON "canon_profile_book"("canon_profile_id", "canonical_order");

-- CreateIndex
CREATE INDEX "versification_scheme_canon_profile_id_idx" ON "versification_scheme"("canon_profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "bible_book_mapping_bible_book_id_key" ON "bible_book_mapping"("bible_book_id");

-- CreateIndex
CREATE INDEX "bible_book_mapping_canon_profile_id_canonical_book_id_idx" ON "bible_book_mapping"("canon_profile_id", "canonical_book_id");

-- CreateIndex
CREATE INDEX "bible_book_mapping_status_idx" ON "bible_book_mapping"("status");

-- CreateIndex
CREATE INDEX "canonical_verse_canonical_book_id_chapter_number_verse_numb_idx" ON "canonical_verse"("canonical_book_id", "chapter_number", "verse_number");

-- CreateIndex
CREATE UNIQUE INDEX "canonical_verse_canon_profile_id_canonical_book_id_chapter__key" ON "canonical_verse"("canon_profile_id", "canonical_book_id", "chapter_number", "verse_number");

-- CreateIndex
CREATE INDEX "bible_verse_alignment_bible_verse_id_status_idx" ON "bible_verse_alignment"("bible_verse_id", "status");

-- CreateIndex
CREATE INDEX "bible_verse_alignment_canonical_verse_id_status_idx" ON "bible_verse_alignment"("canonical_verse_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "bible_verse_alignment_bible_verse_id_canonical_verse_id_key" ON "bible_verse_alignment"("bible_verse_id", "canonical_verse_id");

-- CreateIndex
CREATE INDEX "study_passage_user_id_source_bible_book_id_chapter_number_idx" ON "study_passage"("user_id", "source_bible_book_id", "chapter_number");

-- CreateIndex
CREATE INDEX "study_passage_canon_profile_id_canonical_book_id_chapter_nu_idx" ON "study_passage"("canon_profile_id", "canonical_book_id", "chapter_number");

-- CreateIndex
CREATE UNIQUE INDEX "study_passage_id_user_id_key" ON "study_passage"("id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "study_passage_user_id_source_start_verse_id_source_end_vers_key" ON "study_passage"("user_id", "source_start_verse_id", "source_end_verse_id");

-- CreateIndex
CREATE INDEX "study_note_user_id_updated_at_idx" ON "study_note"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "study_note_notebook_id_user_id_idx" ON "study_note"("notebook_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "study_note_id_user_id_key" ON "study_note"("id", "user_id");

-- CreateIndex
CREATE INDEX "study_note_passage_user_id_passage_id_idx" ON "study_note_passage"("user_id", "passage_id");

-- CreateIndex
CREATE INDEX "passage_highlight_user_id_updated_at_idx" ON "passage_highlight"("user_id", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "passage_highlight_user_id_passage_id_key" ON "passage_highlight"("user_id", "passage_id");

-- CreateIndex
CREATE INDEX "passage_bookmark_user_id_created_at_idx" ON "passage_bookmark"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "passage_bookmark_user_id_passage_id_key" ON "passage_bookmark"("user_id", "passage_id");

-- CreateIndex
CREATE INDEX "study_notebook_user_id_updated_at_idx" ON "study_notebook"("user_id", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "study_notebook_id_user_id_key" ON "study_notebook"("id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "study_notebook_user_id_name_key" ON "study_notebook"("user_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "study_tag_id_user_id_key" ON "study_tag"("id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "study_tag_user_id_name_key" ON "study_tag"("user_id", "name");

-- CreateIndex
CREATE INDEX "study_note_tag_user_id_tag_id_idx" ON "study_note_tag"("user_id", "tag_id");

-- CreateIndex
CREATE INDEX "reading_progress_user_id_updated_at_idx" ON "reading_progress"("user_id", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "reading_progress_user_id_source_bible_book_id_key" ON "reading_progress"("user_id", "source_bible_book_id");

-- AddForeignKey
ALTER TABLE "canon_profile_book" ADD CONSTRAINT "canon_profile_book_canon_profile_id_fkey" FOREIGN KEY ("canon_profile_id") REFERENCES "canon_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canon_profile_book" ADD CONSTRAINT "canon_profile_book_canonical_book_id_fkey" FOREIGN KEY ("canonical_book_id") REFERENCES "canonical_book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "versification_scheme" ADD CONSTRAINT "versification_scheme_canon_profile_id_fkey" FOREIGN KEY ("canon_profile_id") REFERENCES "canon_profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bible_book_mapping" ADD CONSTRAINT "bible_book_mapping_bible_book_id_fkey" FOREIGN KEY ("bible_book_id") REFERENCES "bible_book"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bible_book_mapping" ADD CONSTRAINT "bible_book_mapping_canon_profile_id_fkey" FOREIGN KEY ("canon_profile_id") REFERENCES "canon_profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bible_book_mapping" ADD CONSTRAINT "bible_book_mapping_canonical_book_id_fkey" FOREIGN KEY ("canonical_book_id") REFERENCES "canonical_book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bible_book_mapping" ADD CONSTRAINT "bible_book_mapping_versification_scheme_id_fkey" FOREIGN KEY ("versification_scheme_id") REFERENCES "versification_scheme"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bible_book_mapping" ADD CONSTRAINT "bible_book_mapping_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canonical_verse" ADD CONSTRAINT "canonical_verse_canon_profile_id_fkey" FOREIGN KEY ("canon_profile_id") REFERENCES "canon_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canonical_verse" ADD CONSTRAINT "canonical_verse_canonical_book_id_fkey" FOREIGN KEY ("canonical_book_id") REFERENCES "canonical_book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bible_verse_alignment" ADD CONSTRAINT "bible_verse_alignment_bible_verse_id_fkey" FOREIGN KEY ("bible_verse_id") REFERENCES "bible_verse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bible_verse_alignment" ADD CONSTRAINT "bible_verse_alignment_canonical_verse_id_fkey" FOREIGN KEY ("canonical_verse_id") REFERENCES "canonical_verse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bible_verse_alignment" ADD CONSTRAINT "bible_verse_alignment_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_canon_profile_id_fkey" FOREIGN KEY ("canon_profile_id") REFERENCES "canon_profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_canonical_book_id_fkey" FOREIGN KEY ("canonical_book_id") REFERENCES "canonical_book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_versification_scheme_id_fkey" FOREIGN KEY ("versification_scheme_id") REFERENCES "versification_scheme"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_canonical_start_verse_id_fkey" FOREIGN KEY ("canonical_start_verse_id") REFERENCES "canonical_verse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_canonical_end_verse_id_fkey" FOREIGN KEY ("canonical_end_verse_id") REFERENCES "canonical_verse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_source_translation_id_fkey" FOREIGN KEY ("source_translation_id") REFERENCES "bible_translation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_source_bible_book_id_fkey" FOREIGN KEY ("source_bible_book_id") REFERENCES "bible_book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_source_start_verse_id_fkey" FOREIGN KEY ("source_start_verse_id") REFERENCES "bible_verse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_passage" ADD CONSTRAINT "study_passage_source_end_verse_id_fkey" FOREIGN KEY ("source_end_verse_id") REFERENCES "bible_verse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_note" ADD CONSTRAINT "study_note_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_note" ADD CONSTRAINT "study_note_notebook_id_user_id_fkey" FOREIGN KEY ("notebook_id", "user_id") REFERENCES "study_notebook"("id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_note_passage" ADD CONSTRAINT "study_note_passage_note_id_user_id_fkey" FOREIGN KEY ("note_id", "user_id") REFERENCES "study_note"("id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_note_passage" ADD CONSTRAINT "study_note_passage_passage_id_user_id_fkey" FOREIGN KEY ("passage_id", "user_id") REFERENCES "study_passage"("id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passage_highlight" ADD CONSTRAINT "passage_highlight_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passage_highlight" ADD CONSTRAINT "passage_highlight_passage_id_user_id_fkey" FOREIGN KEY ("passage_id", "user_id") REFERENCES "study_passage"("id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passage_bookmark" ADD CONSTRAINT "passage_bookmark_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passage_bookmark" ADD CONSTRAINT "passage_bookmark_passage_id_user_id_fkey" FOREIGN KEY ("passage_id", "user_id") REFERENCES "study_passage"("id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_notebook" ADD CONSTRAINT "study_notebook_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_tag" ADD CONSTRAINT "study_tag_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_note_tag" ADD CONSTRAINT "study_note_tag_note_id_user_id_fkey" FOREIGN KEY ("note_id", "user_id") REFERENCES "study_note"("id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_note_tag" ADD CONSTRAINT "study_note_tag_tag_id_user_id_fkey" FOREIGN KEY ("tag_id", "user_id") REFERENCES "study_tag"("id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_source_translation_id_fkey" FOREIGN KEY ("source_translation_id") REFERENCES "bible_translation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_source_bible_book_id_fkey" FOREIGN KEY ("source_bible_book_id") REFERENCES "bible_book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_last_read_verse_id_fkey" FOREIGN KEY ("last_read_verse_id") REFERENCES "bible_verse"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_canon_profile_id_fkey" FOREIGN KEY ("canon_profile_id") REFERENCES "canon_profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_canonical_book_id_fkey" FOREIGN KEY ("canonical_book_id") REFERENCES "canonical_book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_versification_scheme_id_fkey" FOREIGN KEY ("versification_scheme_id") REFERENCES "versification_scheme"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

