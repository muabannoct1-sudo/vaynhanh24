#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${SUPABASE_DB_URL:?Set SUPABASE_DB_URL to the session pooler or direct connection URL}"
: "${BACKUP_AGE_RECIPIENT:?Set BACKUP_AGE_RECIPIENT to the age public key}"
output=${1:?Pass the destination .dump.age file}
if [[ "$output" != *.dump.age || -e "$output" ]]; then
  echo "The destination must be a new .dump.age file." >&2
  exit 1
fi

partial=$(mktemp "${output}.partial.XXXXXXXX")
trap 'rm -f -- "$partial"' EXIT

# Capture Auth and application rows from the same database snapshot.
dump_options=(
  --dbname="$SUPABASE_DB_URL"
  --format=custom
  --schema=public
  --schema=private
  --schema=auth
  --schema=supabase_migrations
  --exclude-table-data=auth.sessions
  --exclude-table-data=auth.refresh_tokens
  --exclude-table-data=auth.one_time_tokens
  --exclude-table-data=auth.flow_state
  --exclude-table-data=auth.audit_log_entries
  --exclude-table-data=auth.mfa_challenges
  --exclude-table-data=private.customer_lookup_attempts
)
pg_dump "${dump_options[@]}" | age --encrypt --recipient "$BACKUP_AGE_RECIPIENT" --output "$partial"

test -s "$partial"
mv -- "$partial" "$output"
