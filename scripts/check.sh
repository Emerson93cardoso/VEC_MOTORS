#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
(cd backend && ./gradlew test bootJar)
(cd frontend && npm ci && npm run build && npx playwright install --with-deps chromium)
export DEMO_PASSWORD="$(openssl rand -hex 16)"
export DB_PASSWORD="$(openssl rand -hex 16)"
export COMPOSE_PROJECT_NAME="vectest$RANDOM"
trap 'docker compose down' EXIT
docker compose up -d --build
curl --fail --retry 25 --retry-delay 3 --retry-all-errors http://localhost:18080/actuator/health
curl --fail --retry 8 --retry-delay 3 --retry-all-errors http://localhost:3000/api/catalog -o /dev/null
(cd frontend && npm test)
