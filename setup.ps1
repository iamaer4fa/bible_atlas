# Bible Atlas Setup Script (Windows / PowerShell)
# Runs: Docker build/start -> Dependencies -> Prisma sync -> Bible import -> Character seeding
# Usage: .\setup.ps1 [postgres_password]
#   If no password provided, defaults to "password" (user can change later)
#
# Requires: Docker Desktop (https://www.docker.com/products/docker-desktop/)
#           Node.js >= 22 (https://nodejs.org/)

$ErrorActionPreference = "Stop"

param(
  [string]$Password = "password"
)

$PROJECT_DIR = (Resolve-Path (Split-Path -Parent $MyInvocation.MyCommand.Definition)).Path
$DOCKER_DIR = Join-Path $PROJECT_DIR "docker"

Write-Host "========================================="
Write-Host "📦 Bible Atlas - Full Setup Script (Windows)"
Write-Host "========================================="

# -------------------------------------------
# Step 0: Prerequisite checks
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Checking prerequisites..."

$docker = Get-Command docker -ErrorAction SilentlyContinue
if (-not $docker) {
  Write-Error "Docker is not installed or not on PATH. Install Docker Desktop from https://www.docker.com/products/docker-desktop/ and try again."
  exit 1
}

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Write-Error "Node.js is not installed or not on PATH. Install Node.js >= 22 from https://nodejs.org/ and try again."
  exit 1
}

$nodeVersion = [int]((node -v).TrimStart('v').Split('.')[0])
if ($nodeVersion -lt 22) {
  Write-Error "Node.js version $nodeVersion detected. Bible Atlas requires Node.js >= 22."
  exit 1
}

Write-Host "   ✅ Prerequisites satisfied (Docker + Node.js $nodeVersion)"

# -------------------------------------------
# Step 1: Create .env file in docker directory
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Configuring environment variables..."

# Generate a BETTER_AUTH_SECRET if missing or still the placeholder.
$betterAuthSecret = ""
if (Test-Path (Join-Path $DOCKER_DIR ".env")) {
  $envContent = Get-Content (Join-Path $DOCKER_DIR ".env") -Raw
  $match = [regex]::Match($envContent, '(?m)^BETTER_AUTH_SECRET=(.*)$')
  if ($match.Success) { $betterAuthSecret = $match.Groups[1].Value.Trim() }
}
$placeholder = "CHANGE_ME_DIFFERENT_RANDOM_SECRET_MIN_32_CHARS_USE_OPENSSL_RAND_BASE64_32"
if ([string]::IsNullOrWhiteSpace($betterAuthSecret) -or $betterAuthSecret -eq $placeholder) {
  $bytes = [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes(32)
  $betterAuthSecret = [Convert]::ToBase64String($bytes)
}

$envContent = @"
POSTGRES_DB=bible_atlas
POSTGRES_USER=bible_atlas
POSTGRES_PASSWORD=$Password
POSTGRES_HOST_AUTH_METHOD=trust
NODE_ENV=production
BETTER_AUTH_SECRET=$betterAuthSecret
BETTER_AUTH_URL=http://localhost:4001
FRONTEND_URL=http://localhost:4000
"@
$envContent | Out-File -FilePath (Join-Path $DOCKER_DIR ".env") -Encoding utf8

# Verify the password was written correctly.
$actualPassword = [regex]::Match((Get-Content (Join-Path $DOCKER_DIR ".env") -Raw), '(?m)^POSTGRES_PASSWORD=(.*)$').Groups[1].Value.Trim()
if ($actualPassword -ne $Password) {
  Write-Warning "⚠️  WARNING: Password mismatch! Expected '$Password', got '$actualPassword'"
}
Write-Host "   ✅ .env file created with POSTGRES_PASSWORD=$Password"

# -------------------------------------------
# Step 2: Start Docker containers
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Starting Docker containers..."
Push-Location $DOCKER_DIR
docker compose up -d --build
Pop-Location

Write-Host "⏳  Waiting for PostgreSQL to be healthy..."
$postgresHealthy = $false
for ($i = 1; $i -le 60; $i++) {
  $health = docker inspect --format '{{.State.Health.Status}}' bible-atlas-postgres 2>$null
  if ($health -eq "healthy") {
    Write-Host "   ✅ PostgreSQL is healthy"
    $postgresHealthy = $true
    break
  }
  if ($i -eq 60) {
    Write-Error "❌ PostgreSQL did not become healthy within 60s; stopping setup."
    exit 1
  }
  Start-Sleep -Seconds 2
}

# -------------------------------------------
# Step 3: Install npm dependencies
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Installing npm dependencies..."
Push-Location $PROJECT_DIR
npm install --legacy-peer-deps
Pop-Location

# -------------------------------------------
# Step 4: Sync Prisma schema and generate client
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Syncing Prisma schema with database..."
$databaseUrl = "postgresql://bible_atlas:$Password@localhost:5433/bible_atlas?schema=public"
Push-Location (Join-Path $PROJECT_DIR "src/server")
$env:DATABASE_URL = $databaseUrl
npx prisma db push

# Apply the additive relationship review and provenance migration.
npx prisma db execute --file ./prisma/migrations/20261220_070000_relationship_review_provenance/migration.sql --schema ./prisma/schema.prisma
Pop-Location

# -------------------------------------------
# Step 5: Seed translation and book metadata
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Seeding Bible translation and book metadata..."
Push-Location (Join-Path $PROJECT_DIR "src/server")
npx tsx prisma/seed.ts --metadata-only
Pop-Location

# -------------------------------------------
# Step 6: Import Bible verses
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Importing WEB Bible verses..."
Push-Location (Join-Path $PROJECT_DIR "src/server")
npx tsx scripts/import-bible.ts
Pop-Location

# -------------------------------------------
# Step 7: Run comprehensive character seed
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Running comprehensive character seed (282+ additional characters)..."
Push-Location (Join-Path $PROJECT_DIR "src/server")
npx tsx scripts/seed-comprehensive-characters.ts
Pop-Location

# -------------------------------------------
# Step 8: Seed profile evidence and idempotent character records
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Seeding character relationships, genealogy, events, and verse evidence..."
Push-Location (Join-Path $PROJECT_DIR "src/server")
npx tsx prisma/seed.ts
Pop-Location

# Preserve Theographic parent assertions separately as pending review records.
Push-Location (Join-Path $PROJECT_DIR "src/server")
npx tsx scripts/reconcile-theographic.ts --apply
Pop-Location

# -------------------------------------------
# Step 9: Populate explicit mentions
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Populating explicit character mentions..."
Push-Location (Join-Path $PROJECT_DIR "src/server")
npx tsx scripts/populate-mentions.ts
Pop-Location

# -------------------------------------------
# Step 10: Bootstrap the first administrator
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Bootstrapping the first administrator..."
$adminEmail = $env:BOOTSTRAP_ADMIN_EMAIL
if ([string]::IsNullOrWhiteSpace($adminEmail)) { $adminEmail = "admin@bibleatlas.local" }
Push-Location (Join-Path $PROJECT_DIR "src/server")
$env:BOOTSTRAP_ADMIN_EMAIL = $adminEmail
npx tsx scripts/bootstrap-admin.ts
Pop-Location

# -------------------------------------------
# Step 11: Restart API to pick up new Prisma client and data
# -------------------------------------------
Write-Host ""
Write-Host "▶️  Restarting API to refresh Prisma client..."
Push-Location $DOCKER_DIR
docker compose restart api
Pop-Location

Write-Host "⏳  Waiting for API to be healthy..."
$apiReady = $false
for ($i = 1; $i -le 30; $i++) {
  try {
    $response = Invoke-WebRequest -Uri "http://localhost:4001/api/translations" -UseBasicParsing -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
      Write-Host "   ✅ API is healthy and responding"
      $apiReady = $true
      break
    }
  } catch {
    # API not ready yet
  }
  if ($i -eq 30) {
    Write-Error "❌ API did not become ready within 30s; stopping setup."
    exit 1
  }
  Start-Sleep -Seconds 2
}

# -------------------------------------------
# Step 12: Summary and URLs
# -------------------------------------------
Write-Host ""
Write-Host "========================================="
Write-Host "🎉 Setup Complete!"
Write-Host "========================================="
Write-Host ""
Write-Host "📊 Seeded Data:"
Write-Host "   • Bible Translations: 1 (WEB)"
Write-Host "   • Bible Books: 66"
Write-Host "   • Biblical Characters: 301"
Write-Host "   • Curated explicit character mentions and profile evidence: seeded"
Write-Host "   • Bible Verses: 31,098"
Write-Host ""
Write-Host "🐳 Docker Services:"
Write-Host "   • bible-atlas-postgres :5433 (postgres://bible_atlas:$Password@localhost:5433/bible_atlas)"
Write-Host "   • bible-atlas-api     :4001 (http://localhost:4001)"
Write-Host "   • bible-atlas-client  :4000 (http://localhost:4000)"
Write-Host ""
Write-Host "🔐 PostgreSQL Access:"
Write-Host "   • Password used: $Password"
Write-Host "   • To secure it later, update the .env file in docker/ and re-run setup"
Write-Host ""
Write-Host "🌐 Access the application at:"
Write-Host "   Frontend:  http://localhost:4000"
Write-Host "   API:       http://localhost:4001"
Write-Host "   PostgreSQL: postgres://bible_atlas:$Password@localhost:5433/bible_atlas"
Write-Host ""
Write-Host "========================================="
Write-Host "⚠️  Important: Set SMTP credentials before enabling account registration in production."
Write-Host "========================================="
