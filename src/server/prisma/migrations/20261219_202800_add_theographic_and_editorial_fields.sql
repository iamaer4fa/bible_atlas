-- Migration: Add theographic_id and editorial audit fields to BiblicalCharacter
-- This migration adds fields to track external data source provenance and editorial corrections
-- without discarding existing records.

-- Add theographic_id to track Theographic Bible Metadata source reference
ALTER TABLE public.biblical_character ADD COLUMN theographic_id TEXT NULL;

-- Add editorial audit fields
ALTER TABLE public.biblical_character ADD COLUMN edited_by TEXT NULL;
ALTER TABLE public.biblical_character ADD COLUMN edit_date TIMESTAMPTZ NULL;
ALTER TABLE public.biblical_character ADD COLUMN edit_reason TEXT NULL;

-- Add comments documenting the new fields
COMMENT ON COLUMN public.biblical_character.theographic_id IS 'Theographic Bible Metadata record ID (e.g., "recv0dAY2ULzJ687g"); preserves original source identifier when importing from Theographic dataset';

COMMENT ON COLUMN public.biblical_character.edited_by IS 'User or system identifier who last edited this record';
COMMENT ON COLUMN public.biblical_character.edit_date IS 'Timestamp of the last editorial change';
COMMENT ON COLUMN public.biblical_character.edit_reason IS 'Free-text reason for the editorial change (e.g., "theographic_import", "conflict_resolution", "data_correction")';

-- Index on theographic_id for efficient lookups by source identifier
CREATE INDEX idx_biblical_character_theographic_id ON public.biblical_character (theographic_id);

-- Index on editorial fields for audit queries
CREATE INDEX idx_biblical_character_edited_by ON public.biblical_character (edited_by);
CREATE INDEX idx_biblical_character_edit_date ON public.biblical_character (edit_date);

-- No data is discarded; all existing records retain their values
-- New columns default to NULL; application code should populate them
-- when importing from Theographic or making editorial changes.