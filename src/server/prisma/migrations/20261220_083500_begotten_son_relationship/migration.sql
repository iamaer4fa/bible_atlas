UPDATE public.character_relationship AS relationship
SET relationship_type = 'begotten_son',
    description = 'Begotten Son of God',
    review_note = 'Reclassified as Begotten Son using John 3:16 and the Gospel testimony to Jesus as Son of God.'
FROM public.biblical_character AS source,
     public.biblical_character AS target
WHERE relationship.source_character_id = source.id
  AND relationship.target_character_id = target.id
  AND source.slug = 'god'
  AND target.slug = 'jesus'
  AND relationship.relationship_type = 'parent'
  AND NOT EXISTS (
    SELECT 1
    FROM public.character_relationship AS existing
    WHERE existing.source_character_id = relationship.source_character_id
      AND existing.target_character_id = relationship.target_character_id
      AND existing.relationship_type = 'begotten_son'
  );

UPDATE public.character_relationship AS relationship
SET review_status = 'rejected',
    reviewed_by = 'relationship-integrity-migration',
    reviewed_at = CURRENT_TIMESTAMP,
    review_note = 'Superseded by the Begotten Son relationship; retained as rejected history.'
FROM public.biblical_character AS source,
     public.biblical_character AS target
WHERE relationship.source_character_id = source.id
  AND relationship.target_character_id = target.id
  AND source.slug = 'god'
  AND target.slug = 'jesus'
  AND relationship.relationship_type = 'parent'
  AND EXISTS (
    SELECT 1
    FROM public.character_relationship AS existing
    WHERE existing.source_character_id = relationship.source_character_id
      AND existing.target_character_id = relationship.target_character_id
      AND existing.relationship_type = 'begotten_son'
  );

UPDATE public.character_relationship AS relationship
SET description = 'Begotten Son of God',
    evidence_status = 'verified',
    review_status = 'verified',
    reviewed_by = 'relationship-integrity-migration',
    reviewed_at = CURRENT_TIMESTAMP,
    review_note = 'Begotten Son relationship reviewed against John 3:16 and Gospel testimony.'
FROM public.biblical_character AS source,
     public.biblical_character AS target
WHERE relationship.source_character_id = source.id
  AND relationship.target_character_id = target.id
  AND source.slug = 'god'
  AND target.slug = 'jesus'
  AND relationship.relationship_type = 'begotten_son';

INSERT INTO public.relationship_evidence (
  id,
  relationship_id,
  verse_id,
  evidence_type,
  supporting_note,
  extraction_method,
  review_status,
  created_at
)
SELECT
  gen_random_uuid()::text,
  relationship.id,
  verse.id,
  'explicit_statement',
  'John 3:16 (World English Bible: "only born Son").',
  'manual',
  'approved',
  CURRENT_TIMESTAMP
FROM public.character_relationship AS relationship
JOIN public.biblical_character AS source ON source.id = relationship.source_character_id
JOIN public.biblical_character AS target ON target.id = relationship.target_character_id
JOIN public.bible_book AS book ON book.name = 'John'
JOIN public.bible_translation AS translation
  ON translation.id = book.translation_id
 AND translation.abbreviation = 'WEB'
JOIN public.bible_verse AS verse
  ON verse.book_id = book.id
 AND verse.translation_id = translation.id
 AND verse.chapter_number = 3
 AND verse.verse_number = 16
WHERE source.slug = 'god'
  AND target.slug = 'jesus'
  AND relationship.relationship_type = 'begotten_son'
  AND NOT EXISTS (
    SELECT 1
    FROM public.relationship_evidence AS existing
    WHERE existing.relationship_id = relationship.id
      AND existing.verse_id = verse.id
  );

INSERT INTO public.relationship_review_decision (
  id,
  relationship_id,
  status,
  reviewed_by,
  reason,
  reviewed_at
)
SELECT
  gen_random_uuid()::text,
  relationship.id,
  'verified',
  'relationship-integrity-migration',
  'Reclassified God → Jesus as Begotten Son, supported by John 3:16 and Gospel testimony.',
  CURRENT_TIMESTAMP
FROM public.character_relationship AS relationship
JOIN public.biblical_character AS source ON source.id = relationship.source_character_id
JOIN public.biblical_character AS target ON target.id = relationship.target_character_id
WHERE source.slug = 'god'
  AND target.slug = 'jesus'
  AND relationship.relationship_type = 'begotten_son'
  AND NOT EXISTS (
    SELECT 1
    FROM public.relationship_review_decision AS existing
    WHERE existing.relationship_id = relationship.id
      AND existing.reviewed_by = 'relationship-integrity-migration'
      AND existing.reason = 'Reclassified God → Jesus as Begotten Son, supported by John 3:16 and Gospel testimony.'
  );

INSERT INTO public.relationship_review_decision (
  id,
  relationship_id,
  status,
  reviewed_by,
  reason,
  reviewed_at
)
SELECT
  gen_random_uuid()::text,
  relationship.id,
  'rejected',
  'relationship-integrity-migration',
  'Superseded by the Begotten Son relationship; retained as rejected history.',
  CURRENT_TIMESTAMP
FROM public.character_relationship AS relationship
JOIN public.biblical_character AS source ON source.id = relationship.source_character_id
JOIN public.biblical_character AS target ON target.id = relationship.target_character_id
WHERE source.slug = 'god'
  AND target.slug = 'jesus'
  AND relationship.relationship_type = 'parent'
  AND relationship.review_status = 'rejected'
  AND relationship.reviewed_by = 'relationship-integrity-migration'
  AND NOT EXISTS (
    SELECT 1
    FROM public.relationship_review_decision AS existing
    WHERE existing.relationship_id = relationship.id
      AND existing.reviewed_by = 'relationship-integrity-migration'
      AND existing.reason = 'Superseded by the Begotten Son relationship; retained as rejected history.'
  );
