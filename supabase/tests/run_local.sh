#!/usr/bin/env bash
# 로컬 PostgreSQL(17)에서 마이그레이션 + RLS 테스트 + 시드 검증. 필요: createdb/psql 권한
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${RLS_TEST_DB:-fc_rls_test}"
dropdb --if-exists "$DB" && createdb "$DB"
psql -q -X -tA -v ON_ERROR_STOP=1 -d "$DB" -f tests/00_local_auth_stub.sql -f migrations/0001_init.sql -f tests/rls_test.sql | grep -E '^(ok|ALL)'
dropdb "$DB" && createdb "$DB"
psql -q -X -tA -v ON_ERROR_STOP=1 -d "$DB" -f tests/00_local_auth_stub.sql -f migrations/0001_init.sql -f seed.sql
echo "seed.sql OK: $(psql -X -tA -d "$DB" -c 'select count(*) from public.opinions') opinions"
dropdb "$DB"
