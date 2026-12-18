# Bible Atlas - Deployment Guide

## Overview

This guide covers deploying Bible Atlas using Docker Compose with a self-contained PostgreSQL database, avoiding conflicts with existing services on the host.

## Port Allocation

| Service | Port | Notes |
|---------|------|-------|
| Nginx (HTTP) | 80 | Optional, for production |
| Nginx (HTTPS) | 443 | Optional, for production |
| Frontend (Vite dev) | 4000 | Development |
| API (Fastify) | 4001 | Development |
| PostgreSQL | 5433 | **Not 5432** - avoids host PostgreSQL |
| pgAdmin | 5050 | Optional, database admin |

## Prerequisites

- Docker 24+
- Docker Compose 2.20+
- 2GB+ RAM available
- 5GB+ disk space

## Quick Start

### 1. Clone and Configure

```bash
cd /home/allanregistos/apps/bible-visuals
cp docker/.env.example docker/.env
# Edit docker/.env with secure passwords
```

### 2. Start Services

```bash
cd docker
docker compose up -d
```

### 3. Initialize Database

```bash
# Run migrations
docker compose exec api npx prisma migrate deploy

# Import Bible data
docker compose exec api npm run import:bible

# Seed initial characters (Adam, etc.)
docker compose exec api npm run seed:characters
```

### 4. Access Application

- Frontend: http://localhost:4000
- API: http://localhost:4001
- API Docs: http://localhost:4001/docs
- pgAdmin: http://localhost:5050 (if enabled)

## Docker Compose Configuration

### File: `docker/docker-compose.yml`

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: bible-atlas-postgres
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-bible_atlas}
      POSTGRES_USER: ${POSTGRES_USER:-bible_atlas}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init-scripts:/docker-entrypoint-initdb.d
    ports:
      - "5433:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - bible-atlas-network
    restart: unless-stopped

  api:
    build:
      context: ..
      dockerfile: docker/Dockerfile.server
    container_name: bible-atlas-api
    environment:
      DATABASE_URL: postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}?schema=public
      NODE_ENV: ${NODE_ENV:-production}
      PORT: 4001
      FRONTEND_URL: ${FRONTEND_URL:-http://localhost:4000}
      JWT_SECRET: ${JWT_SECRET}
      LOG_LEVEL: ${LOG_LEVEL:-info}
    ports:
      - "4001:4001"
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - bible-atlas-network
    restart: unless-stopped

  client:
    build:
      context: ..
      dockerfile: docker/Dockerfile.client
    container_name: bible-atlas-client
    environment:
      VITE_API_URL: http://localhost:4001
    ports:
      - "4000:4000"
    depends_on:
      - api
    networks:
      - bible-atlas-network
    restart: unless-stopped

  # Optional: Database administration
  pgadmin:
    image: dpage/pgadmin4:latest
    container_name: bible-atlas-pgadmin
    environment:
      PGADMIN_DEFAULT_EMAIL: ${PGADMIN_EMAIL:-admin@bibleatlas.local}
      PGADMIN_DEFAULT_PASSWORD: ${PGADMIN_PASSWORD}
      PGADMIN_CONFIG_SERVER_MODE: 'False'
    ports:
      - "5050:80"
    volumes:
      - pgadmin_data:/var/lib/pgadmin
    depends_on:
      - postgres
    networks:
      - bible-atlas-network
    restart: unless-stopped
    profiles:
      - admin

volumes:
  postgres_data:
  pgadmin_data:

networks:
  bible-atlas-network:
    driver: bridge
```

### File: `docker/.env.example`

```bash
# Database
POSTGRES_DB=bible_atlas
POSTGRES_USER=bible_atlas
POSTGRES_PASSWORD=CHANGE_ME_SECURE_PASSWORD

# API
NODE_ENV=production
JWT_SECRET=CHANGE_ME_VERY_LONG_RANDOM_STRING_MIN_32_CHARS
LOG_LEVEL=info
FRONTEND_URL=http://localhost:4000

# Frontend
VITE_API_URL=http://localhost:4001

# pgAdmin (optional)
PGADMIN_EMAIL=admin@bibleatlas.local
PGADMIN_PASSWORD=CHANGE_ME_SECURE_PASSWORD
```

### File: `docker/Dockerfile.server`

```dockerfile
FROM node:22-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY src/server/package.json src/server/package-lock.json* ./
RUN npm ci

# Generate Prisma Client
COPY src/server/prisma ./prisma/
RUN npx prisma generate

# Build the application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY src/server/ ./
RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 fastify

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./
COPY --from=builder /app/prisma ./prisma/

USER fastify

EXPOSE 4001

CMD ["node", "dist/server.js"]
```

### File: `docker/Dockerfile.client`

```dockerfile
FROM node:22-alpine AS base

# Build stage
FROM base AS builder
WORKDIR /app
COPY src/client/package.json src/client/package-lock.json* ./
RUN npm ci
COPY src/client/ ./
RUN npm run build

# Production stage - Nginx
FROM nginx:alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 4000
CMD ["nginx", "-g", "daemon off;"]
```

### File: `docker/nginx.conf`

```nginx
server {
    listen 4000;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Static assets caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API proxy (for production with same-origin)
    location /api/ {
        proxy_pass http://api:4001/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";
    add_header Referrer-Policy "strict-origin-when-cross-origin";
}
```

## Database Initialization

### File: `docker/init-scripts/01-extensions.sql`

```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- Full-text search configuration for English
-- (Prisma will handle tsvector column and triggers)
```

## Production Deployment

### With Cloudflare Tunnel

If using Cloudflare Tunnel for external access:

1. **Don't expose ports 4000/4001/5433 publicly**
2. **Configure Cloudflare Tunnel** to route to `http://localhost:4000`
3. **Set environment variables**:
   ```bash
   FRONTEND_URL=https://your-domain.com
   VITE_API_URL=https://your-domain.com/api
   ```
4. **Update nginx.conf** for HTTPS headers:
   ```nginx
   proxy_set_header X-Forwarded-Proto https;
   proxy_set_header X-Forwarded-Ssl on;
   ```

### SSL/TLS (Let's Encrypt with Nginx)

For direct HTTPS without Cloudflare:

1. Add certbot to docker-compose
2. Mount cert volumes
3. Update nginx.conf for SSL

### Environment-Specific Overrides

```bash
# Development
docker compose -f docker-compose.yml -f docker-compose.dev.yml up

# Production
docker compose -f docker-compose.yml -f docker-compose.prod.yml up
```

## Backup and Restore

### Backup Database

```bash
# Create backup
docker compose exec postgres pg_dump -U bible_atlas bible_atlas > backup_$(date +%Y%m%d_%H%M%S).sql

# Compressed backup
docker compose exec postgres pg_dump -U bible_atlas bible_atlas | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz
```

### Restore Database

```bash
# Stop API to prevent connections
docker compose stop api

# Restore
docker compose exec -T postgres psql -U bible_atlas bible_atlas < backup_20261217_120000.sql

# Or for compressed
gunzip -c backup_20261217_120000.sql.gz | docker compose exec -T postgres psql -U bible_atlas bible_atlas

# Restart API
docker compose start api
```

### Automated Daily Backup (Cron)

```bash
# Add to host crontab
0 2 * * * cd /home/allanregistos/apps/bible-visuals/docker && docker compose exec -T postgres pg_dump -U bible_atlas bible_atlas | gzip > /backups/bible_atlas_$(date +\%Y\%m\%d).sql.gz
```

## Monitoring and Logs

### View Logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f api
docker compose logs -f client
docker compose logs -f postgres
```

### Health Checks

```bash
# API health
curl http://localhost:4001/health

# Database connectivity
docker compose exec api npx prisma db execute --stdin <<< "SELECT 1"
```

## Troubleshooting

### Port Conflicts

If ports 4000, 4001, 5433 are in use:
```bash
# Check what's using them
ss -tlnp | grep -E '(4000|4001|5433)'

# Change ports in docker-compose.yml and .env
```

### Database Connection Issues

```bash
# Check postgres logs
docker compose logs postgres

# Verify credentials
docker compose exec postgres psql -U bible_atlas -d bible_atlas -c "SELECT current_user, current_database()"
```

### Migration Failures

```bash
# Check migration status
docker compose exec api npx prisma migrate status

# Reset database (DEVELOPMENT ONLY - destroys data)
docker compose exec api npx prisma migrate reset --force

# Then re-run migrations
docker compose exec api npx prisma migrate deploy
```

### Frontend Build Issues

```bash
# Rebuild client
docker compose build --no-cache client
docker compose up -d client
```

## Scaling Considerations

### Current Architecture (Single Instance)
- Suitable for: Development, small teams, personal use
- Database: Single PostgreSQL instance
- API: Single Fastify process
- Frontend: Static files via Nginx

### Horizontal Scaling (Future)
- API: Multiple replicas behind load balancer
- Database: Read replicas for query distribution
- Frontend: CDN for static assets
- Session: Redis for shared session store

## Security Checklist

- [ ] Change all default passwords in `.env`
- [ ] Use strong JWT_SECRET (64+ random chars)
- [ ] Don't expose PostgreSQL port (5433) publicly
- [ ] Use Cloudflare Tunnel or VPN for remote access
- [ ] Enable pgAdmin only on admin profile
- [ ] Regular security updates: `docker compose pull && docker compose up -d`
- [ ] Monitor logs for unusual activity
- [ ] Backup encryption for offsite storage

## Maintenance

### Weekly
- Check disk space: `df -h`
- Review logs for errors
- Verify backup integrity

### Monthly
- Update base images: `docker compose pull`
- Apply security patches
- Review database size and performance
- Test restore from backup

### Quarterly
- Rotate secrets (JWT_SECRET, DB password)
- Review access logs
- Capacity planning