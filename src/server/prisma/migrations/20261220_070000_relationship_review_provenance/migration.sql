DO $$
BEGIN
  CREATE TYPE relationship_review_status AS ENUM ('pending', 'verified', 'rejected', 'disputed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

ALTER TABLE public.character_relationship
  ADD COLUMN IF NOT EXISTS review_status relationship_review_status NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS reviewed_by TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS review_note TEXT;

ALTER TABLE public.genealogy_edge
  ADD COLUMN IF NOT EXISTS review_status relationship_review_status NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS reviewed_by TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS review_note TEXT;

CREATE TABLE IF NOT EXISTS public.theographic_import (
  id TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  repository_url TEXT NOT NULL,
  commit_hash TEXT NOT NULL,
  attribution TEXT NOT NULL,
  people_count INTEGER NOT NULL,
  parent_assertion_count INTEGER NOT NULL,
  report JSONB NOT NULL,
  imported_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT theographic_import_source_name_commit_hash_key UNIQUE (source_name, commit_hash)
);

CREATE TABLE IF NOT EXISTS public.theographic_relationship_assertion (
  id TEXT PRIMARY KEY,
  import_id TEXT NOT NULL,
  parent_record_id TEXT NOT NULL,
  child_record_id TEXT NOT NULL,
  parent_name TEXT NOT NULL,
  child_name TEXT NOT NULL,
  parent_slug TEXT,
  child_slug TEXT,
  source_fields TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  associated_verse_record_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  raw_assertion JSONB NOT NULL,
  parent_character_id TEXT,
  child_character_id TEXT,
  review_status relationship_review_status NOT NULL DEFAULT 'pending',
  reviewed_by TEXT,
  reviewed_at TIMESTAMP(3),
  review_note TEXT,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT theographic_relationship_assertion_import_fk
    FOREIGN KEY (import_id) REFERENCES public.theographic_import(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT theographic_relationship_assertion_parent_character_fk
    FOREIGN KEY (parent_character_id) REFERENCES public.biblical_character(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT theographic_relationship_assertion_child_character_fk
    FOREIGN KEY (child_character_id) REFERENCES public.biblical_character(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT theographic_relationship_assertion_import_id_parent_record__key
    UNIQUE (import_id, parent_record_id, child_record_id)
);

CREATE TABLE IF NOT EXISTS public.relationship_review_decision (
  id TEXT PRIMARY KEY,
  relationship_id TEXT,
  genealogy_edge_id TEXT,
  source_assertion_id TEXT,
  status relationship_review_status NOT NULL,
  reviewed_by TEXT NOT NULL,
  reason TEXT NOT NULL,
  reviewed_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT relationship_review_decision_one_target_check
    CHECK (num_nonnulls(relationship_id, genealogy_edge_id, source_assertion_id) = 1),
  CONSTRAINT relationship_review_decision_relationship_fk
    FOREIGN KEY (relationship_id) REFERENCES public.character_relationship(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT relationship_review_decision_genealogy_fk
    FOREIGN KEY (genealogy_edge_id) REFERENCES public.genealogy_edge(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT relationship_review_decision_assertion_fk
    FOREIGN KEY (source_assertion_id)
    REFERENCES public.theographic_relationship_assertion(id) ON DELETE RESTRICT ON UPDATE CASCADE
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'relationship_review_decision_one_target_check'
      AND conrelid = 'public.relationship_review_decision'::regclass
  ) THEN
    ALTER TABLE public.relationship_review_decision
      ADD CONSTRAINT relationship_review_decision_one_target_check
      CHECK (num_nonnulls(relationship_id, genealogy_edge_id, source_assertion_id) = 1);
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS character_relationship_review_status_idx
  ON public.character_relationship(review_status);
CREATE INDEX IF NOT EXISTS genealogy_edge_review_status_idx
  ON public.genealogy_edge(review_status);
CREATE INDEX IF NOT EXISTS theographic_relationship_assertion_review_status_idx
  ON public.theographic_relationship_assertion(review_status);
CREATE INDEX IF NOT EXISTS theographic_relationship_assertion_parent_record_id_idx
  ON public.theographic_relationship_assertion(parent_record_id);
CREATE INDEX IF NOT EXISTS theographic_relationship_assertion_child_record_id_idx
  ON public.theographic_relationship_assertion(child_record_id);
CREATE INDEX IF NOT EXISTS theographic_relationship_assertion_parent_character_id_chil_idx
  ON public.theographic_relationship_assertion(parent_character_id, child_character_id);
CREATE INDEX IF NOT EXISTS relationship_review_decision_relationship_reviewed_at_idx
  ON public.relationship_review_decision(relationship_id, reviewed_at);
CREATE INDEX IF NOT EXISTS relationship_review_decision_genealogy_reviewed_at_idx
  ON public.relationship_review_decision(genealogy_edge_id, reviewed_at);
CREATE INDEX IF NOT EXISTS relationship_review_decision_assertion_reviewed_at_idx
  ON public.relationship_review_decision(source_assertion_id, reviewed_at);
CREATE INDEX IF NOT EXISTS biblical_character_theographic_id_idx
  ON public.biblical_character(theographic_id);

-- Automatically inferred name co-occurrences are retained but are not approved.
UPDATE public.character_relationship AS relationship
SET review_status = 'pending',
    reviewed_by = 'relationship-integrity-bootstrap',
    reviewed_at = CURRENT_TIMESTAMP,
    review_note = 'Automatic name co-occurrence is not proof of a relationship; manual review required.'
WHERE EXISTS (
  SELECT 1
  FROM public.relationship_evidence AS evidence
  WHERE evidence.relationship_id = relationship.id
    AND evidence.extraction_method = 'rule_based'
)
AND relationship.reviewed_by IS NULL;

-- Existing curated seed rows with an actual manual verse citation retain their prior approved state.
UPDATE public.character_relationship AS relationship
SET review_status = 'verified',
    reviewed_by = 'curated-seed-bootstrap',
    reviewed_at = CURRENT_TIMESTAMP,
    review_note = 'Existing manually curated relationship with linked Scripture evidence.'
WHERE relationship.evidence_status = 'verified'
  AND EXISTS (
    SELECT 1
    FROM public.relationship_evidence AS evidence
    WHERE evidence.relationship_id = relationship.id
      AND evidence.extraction_method = 'manual'
      AND evidence.verse_id IS NOT NULL
  )
  AND NOT EXISTS (
    SELECT 1
    FROM public.relationship_evidence AS evidence
    WHERE evidence.relationship_id = relationship.id
      AND evidence.extraction_method = 'rule_based'
  )
  AND relationship.reviewed_by IS NULL;

-- Reject known false-positive parent assertions without deleting their evidence or source rows.
UPDATE public.character_relationship AS relationship
SET review_status = 'rejected',
    reviewed_by = 'relationship-integrity-audit',
    reviewed_at = CURRENT_TIMESTAMP,
    review_note = CASE
      WHEN parent.slug = 'jonah' AND child.slug = 'peter'
        THEN 'John 21:15 names Peter''s father as Jonah; it does not identify him as the Old Testament prophet.'
      WHEN parent.slug = 'god' AND child.slug = 'peter'
        THEN 'Matthew 16:16 calls Jesus the Son of God; it does not establish Peter as God''s child.'
      WHEN parent.slug = 'simon-zelotes'
        THEN 'Acts 1:13 lists apostles; it does not state that Simon the Zealot is Peter or Andrew''s parent.'
      ELSE 'Mark 3:18 lists apostles; it does not state that Thaddaeus is Andrew''s parent.'
    END
FROM public.biblical_character AS parent,
     public.biblical_character AS child
WHERE relationship.source_character_id = parent.id
  AND relationship.target_character_id = child.id
  AND relationship.relationship_type = 'parent'
  AND (
    (parent.slug = 'jonah' AND child.slug = 'peter')
    OR (parent.slug = 'god' AND child.slug = 'peter')
    OR (parent.slug = 'simon-zelotes' AND child.slug IN ('peter', 'andrew'))
    OR (parent.slug = 'thaddaeus' AND child.slug = 'andrew')
  )
  AND relationship.reviewed_by IN (
    'relationship-integrity-bootstrap',
    'curated-seed-bootstrap',
    'relationship-integrity-audit'
  );

-- Keep seeded genealogy edges, but expose only reference-backed curated lines by default.
UPDATE public.genealogy_edge AS edge
SET review_status = 'verified',
    reviewed_by = 'curated-seed-bootstrap',
    reviewed_at = CURRENT_TIMESTAMP,
    review_note = 'Existing curated genealogy seed; citation corrected where required.'
WHERE edge.source_type IN ('genesis_5', 'genesis_11', 'luke_3')
  AND edge.verse_id IS NOT NULL
  AND edge.reviewed_by IS NULL;

UPDATE public.genealogy_edge AS edge
SET review_status = 'pending',
    reviewed_by = 'relationship-integrity-bootstrap',
    reviewed_at = CURRENT_TIMESTAMP,
    review_note = 'Automatically inferred parentage is not proof; manual review required.'
WHERE edge.source_type = 'web_explicit_parentage'
  AND edge.reviewed_by IS NULL;

UPDATE public.genealogy_edge AS edge
SET review_status = 'rejected',
    reviewed_by = 'relationship-integrity-audit',
    reviewed_at = CURRENT_TIMESTAMP,
    review_note = CASE
      WHEN parent.slug = 'jonah' AND child.slug = 'peter'
        THEN 'John 21:15 names Peter''s father as Jonah; source identity is not the prophet Jonah.'
      WHEN parent.slug = 'god' AND child.slug = 'peter'
        THEN 'Matthew 16:16 does not establish a genealogical parent-child relationship.'
      WHEN parent.slug = 'simon-zelotes'
        THEN 'Acts 1:13 is an apostle list, not a parent-child statement.'
      ELSE 'Mark 3:18 is an apostle list, not a parent-child statement.'
    END
FROM public.biblical_character AS parent,
     public.biblical_character AS child
WHERE edge.parent_id = parent.id
  AND edge.child_id = child.id
  AND edge.source_type = 'web_explicit_parentage'
  AND (
    (parent.slug = 'jonah' AND child.slug = 'peter')
    OR (parent.slug = 'god' AND child.slug = 'peter')
    OR (parent.slug = 'simon-zelotes' AND child.slug IN ('peter', 'andrew'))
    OR (parent.slug = 'thaddaeus' AND child.slug = 'andrew')
  )
  AND edge.reviewed_by IN (
    'relationship-integrity-bootstrap',
    'curated-seed-bootstrap',
    'relationship-integrity-audit'
  );

-- Correct off-by-one and unrelated citations in the existing Genesis 11 seed edges.
WITH corrected_refs(parent_slug, child_slug, chapter_number, verse_number, previous_note) AS (
  VALUES
    ('noah', 'shem', 10, 1, 'Genesis 11:10'),
    ('shem', 'arphaxad', 11, 10, 'Genesis 11:12'),
    ('arphaxad', 'salah', 11, 12, 'Genesis 11:13'),
    ('peleg', 'reu', 11, 18, 'Genesis 11:17'),
    ('reu', 'serug', 11, 20, 'Genesis 11:18'),
    ('serug', 'nahor', 11, 22, 'Genesis 11:20'),
    ('nahor', 'terah', 11, 24, 'Genesis 11:23')
)
UPDATE public.genealogy_edge AS edge
SET source_type = CASE
      WHEN corrected.parent_slug = 'noah' AND corrected.child_slug = 'shem' THEN 'genesis_10'
      ELSE edge.source_type
    END,
    verse_id = verse.id,
    notes = format('Genesis %s:%s', corrected.chapter_number, corrected.verse_number),
    review_note = concat_ws(
      ' ',
      NULLIF(edge.review_note, ''),
      format('Citation normalized to Genesis %s:%s from the curated genealogy.', corrected.chapter_number, corrected.verse_number)
    )
FROM corrected_refs AS corrected
JOIN public.biblical_character AS parent ON parent.slug = corrected.parent_slug
JOIN public.biblical_character AS child ON child.slug = corrected.child_slug
JOIN public.bible_book AS book ON book.name = 'Genesis'
JOIN public.bible_translation AS translation
  ON translation.id = book.translation_id
 AND translation.abbreviation = 'WEB'
JOIN public.bible_verse AS verse
  ON verse.book_id = book.id
 AND verse.chapter_number = corrected.chapter_number
 AND verse.verse_number = corrected.verse_number
WHERE edge.source_type = 'genesis_11'
  AND edge.parent_id = parent.id
  AND edge.child_id = child.id
  AND edge.reviewed_by = 'curated-seed-bootstrap'
  AND (edge.notes IS NULL OR edge.notes = corrected.previous_note)
  AND (
    corrected.parent_slug != 'noah'
    OR NOT EXISTS (
      SELECT 1
      FROM public.genealogy_edge AS existing_edge
      WHERE existing_edge.parent_id = edge.parent_id
        AND existing_edge.child_id = edge.child_id
        AND existing_edge.source_type = 'genesis_10'
        AND existing_edge.id != edge.id
    )
  )
  AND edge.notes IS DISTINCT FROM format('Genesis %s:%s', corrected.chapter_number, corrected.verse_number);
