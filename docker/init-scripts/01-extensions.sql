-- Bible Atlas - Database Extensions
-- Run on database initialization

-- UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Trigram indexes for fuzzy search
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- GIN index support for btree
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- Full-text search is handled by Prisma via tsvector column and triggers
-- No additional extension needed for basic English text search