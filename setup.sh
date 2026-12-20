#!/bin/bash
# Bible Atlas Setup Script
# Runs: Docker build/start -> Dependencies -> Prisma sync -> Bible import -> Character seeding
# Usage: bash setup.sh [postgres_password]
#   If no password provided, defaults to "password" (user can change later)

set -e

# Portable in-place sed: GNU sed (Linux) accepts `sed -i` with no extension,
# but BSD sed (macOS) requires `sed -i ''`.
sed_inplace() {
  if [[ "$OSTYPE" == "darwin"* ]]; then
    sed -i '' "$@"
  else
    sed -i "$@"
  fi
}

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

# Handle optional password parameter - MUST be captured BEFORE any other commands
PASSWORD="${1:-password}"
shift || true

DOCKER_DIR="$PROJECT_DIR/docker"

echo "========================================="
echo "📦 Bible Atlas - Full Setup Script"
echo "========================================="

# -------------------------------------------
# Step 1: Create .env file in docker directory
# -------------------------------------------
echo ""
echo "▶️  Configuring environment variables..."

# Explicitly write the .env file with the captured password
BETTER_AUTH_SECRET=""
if [ -f "$DOCKER_DIR/.env" ]; then
  BETTER_AUTH_SECRET=$(sed -n 's/^BETTER_AUTH_SECRET=//p' "$DOCKER_DIR/.env" | head -n 1)
fi
if [ -z "$BETTER_AUTH_SECRET" ] || [ "$BETTER_AUTH_SECRET" = "CHANGE_ME_DIFFERENT_RANDOM_SECRET_MIN_32_CHARS_USE_OPENSSL_RAND_BASE64_32" ]; then
  BETTER_AUTH_SECRET=$(openssl rand -base64 32 | tr -d '\n')
fi
cat > "$DOCKER_DIR/.env" <<EOF
POSTGRES_DB=bible_atlas
POSTGRES_USER=bible_atlas
POSTGRES_PASSWORD=$PASSWORD
POSTGRES_HOST_AUTH_METHOD=trust
NODE_ENV=production
BETTER_AUTH_SECRET=$BETTER_AUTH_SECRET
BETTER_AUTH_URL=http://localhost:4001
FRONTEND_URL=http://localhost:4000
EOF

# Verify the .env file was created correctly
ACTUAL_PASSWORD=$(grep 'POSTGRES_PASSWORD=' "$DOCKER_DIR/.env" | cut -d'=' -f2)
if [ "$ACTUAL_PASSWORD" != "$PASSWORD" ]; then
  echo "⚠️  WARNING: Password mismatch! Expected '$PASSWORD', got '$ACTUAL_PASSWORD'"
  sed_inplace "s/POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$PASSWORD/" "$DOCKER_DIR/.env"
  ACTUAL_PASSWORD=$(grep 'POSTGRES_PASSWORD=' "$DOCKER_DIR/.env" | cut -d'=' -f2)
fi
echo "   ✅ .env file created with POSTGRES_PASSWORD=$PASSWORD"

# -------------------------------------------
# Step 2: Start Docker containers
# -------------------------------------------
echo ""
echo "▶️  Starting Docker containers..."
cd "$DOCKER_DIR"
docker compose up -d --build

cd "$PROJECT_DIR"

echo "⏳  Waiting for PostgreSQL to be healthy..."
for i in {1..60}; do
  HEALTH=$(docker inspect --format '{{.State.Health.Status}}' bible-atlas-postgres 2>/dev/null || echo "unhealthy")
  if [ "$HEALTH" = "healthy" ]; then
    echo "✅ PostgreSQL is healthy"
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "❌ PostgreSQL did not become healthy within 60s; stopping setup."
    exit 1
  fi
  sleep 2
done

# -------------------------------------------
# Step 3: Install npm dependencies
# -------------------------------------------
echo ""
echo "▶️  Installing npm dependencies..."
npm install --legacy-peer-deps

# -------------------------------------------
# Step 4: Sync Prisma schema and generate client
# -------------------------------------------
echo ""
echo "▶️  syncing Prisma schema with database..."
cd "$PROJECT_DIR/src/server"
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
  npx prisma db push

# Apply the additive relationship review and provenance migration.
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
  npx prisma db execute \
    --file ./prisma/migrations/20261220_070000_relationship_review_provenance/migration.sql \
    --schema ./prisma/schema.prisma

# -------------------------------------------
# Step 5: Seed translation and book metadata required by the verse importer
# -------------------------------------------
echo ""
echo "▶️  Seeding Bible translation and book metadata..."
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
  npx tsx prisma/seed.ts --metadata-only

# -------------------------------------------
# Step 6: Import Bible verses
# -------------------------------------------
echo ""
echo "▶️  Importing WEB Bible verses..."
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
  npx tsx scripts/import-bible.ts

# -------------------------------------------
# Step 6a: Import ASV Bible verses
# -------------------------------------------
echo ""
echo "▶️  Importing ASV Bible verses..."
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
  npx tsx scripts/import-asv.ts || echo "⚠️  ASV import failed or incomplete; continuing setup."

# -------------------------------------------
# Step 7: Run comprehensive seed (282+ more characters = 301 total)
# -------------------------------------------
echo ""
echo "▶️  Running comprehensive character seed (282+ additional characters)..."
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
  npx tsx scripts/seed-comprehensive-characters.ts

# -------------------------------------------
# Step 8: Seed profile evidence and idempotent character records
# -------------------------------------------
echo ""
echo "▶️  Seeding character relationships, genealogy, events, and verse evidence..."
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
  npx tsx prisma/seed.ts

# Preserve Theographic parent assertions separately as pending review records.
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
  npx tsx scripts/reconcile-theographic.ts --apply

# -------------------------------------------
# Step 9: Populate explicit mentions, including Revelation's 144,000
# -------------------------------------------
echo ""
echo "▶️  Populating explicit character mentions..."
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
  npx tsx scripts/populate-mentions.ts

# -------------------------------------------
# Step 10: Bootstrap the first administrator if needed
# -------------------------------------------
echo ""
echo "▶️  Bootstrapping the first administrator..."
DATABASE_URL="postgresql://bible_atlas:$PASSWORD@localhost:5433/bible_atlas?schema=public" \
BOOTSTRAP_ADMIN_EMAIL="${BOOTSTRAP_ADMIN_EMAIL:-admin@bibleatlas.local}" \
  npx tsx scripts/bootstrap-admin.ts

# -------------------------------------------
# Step 11: Restart API to pick up new Prisma client and data
# -------------------------------------------
echo ""
echo "▶️  Restarting API to refresh Prisma client..."
(cd "$DOCKER_DIR" && docker compose restart api)

echo "⏳  Waiting for API to be healthy..."
for i in {1..30}; do
  API_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:4001/api/translations 2>/dev/null || echo "000")
  if [ "$API_HEALTH" = "200" ]; then
    echo "✅ API is healthy and responding"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "❌ API did not become ready within 30s; stopping setup."
    exit 1
  fi
  sleep 2
done

# -------------------------------------------
# Step 9: Summary and URLs
# -------------------------------------------
echo ""
echo "========================================="
echo "🎉 Setup Complete!"
echo "========================================="
echo ""
echo "📊 Seeded Data:"
echo "   • Bible Translations: 1 (WEB)"
echo "   • Bible Books: 66"
echo "   • Biblical Characters: 301"
echo "   • Curated explicit character mentions and profile evidence: seeded"
echo "   • Bible Verses: 31,098"
echo ""
echo "🐳 Docker Services:"
echo "   • bible-atlas-postgres :5433 (postgres://bible_atlas:$PASSWORD@localhost:5433/bible_atlas)"
echo "   • bible-atlas-api     :4001 (http://localhost:4001)"
echo "   • bible-atlas-client  :4000 (http://localhost:4000)"
echo ""
echo "🔐 PostgreSQL Access:"
echo "   • Password used: $PASSWORD"
echo "   • To secure it later, update the .env file in docker/ and re-run setup"
echo ""
echo "🌐 Access the application at:"
echo "   Frontend:  http://localhost:4000"
echo "   API:       http://localhost:4001"
echo "   PostgreSQL: postgres://bible_atlas:$PASSWORD@localhost:5433/bible_atlas"
echo ""
echo "========================================="
echo "⚠️  Important: Set SMTP credentials before enabling account registration in production."
echo "========================================="