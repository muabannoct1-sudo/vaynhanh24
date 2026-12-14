#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${RESTORE_DB_URL:?Set RESTORE_DB_URL to the session pooler or direct URL of a fresh Supabase project}"
archive=${1:?Pass the .dump.age backup file}
identity=${2:?Pass the age private key file}

work_dir=$(mktemp -d)
trap 'rm -f -- "$work_dir/archive.dump" "$work_dir/all.list" "$work_dir/app.list" "$work_dir/restore.list" "$work_dir/restore.sql"; rmdir -- "$work_dir"' EXIT

age --decrypt --identity "$identity" --output "$work_dir/archive.dump" "$archive"

pg_restore --list "$work_dir/archive.dump" > "$work_dir/all.list"
pg_restore --list --schema=public --schema=private --schema=supabase_migrations \
  "$work_dir/archive.dump" > "$work_dir/app.list"

awk '$4 == "SCHEMA" && $5 == "-" && ($6 == "private" || $6 == "supabase_migrations")' \
  "$work_dir/all.list" > "$work_dir/restore.list"

# Keep the target's managed Auth schema. Load its accounts before the staff foreign key.
for table in users identities mfa_factors; do
  awk -v table="$table" '$4 == "TABLE" && $5 == "DATA" && $6 == "auth" && $7 == table { print; found = 1 }
    END { if (!found) exit 1 }' "$work_dir/all.list" >> "$work_dir/restore.list"
done
awk '$4 != "SCHEMA" && !($4 == "ACL" && $5 == "-" && $6 == "SCHEMA")' \
  "$work_dir/app.list" >> "$work_dir/restore.list"
awk '$4 == "ACL" && $5 == "-" && $6 == "SCHEMA" && ($7 == "public" || $7 == "private" || $7 == "supabase_migrations")' \
  "$work_dir/all.list" >> "$work_dir/restore.list"

# Ignore Supabase's internal column-version metadata, keeping table data intact.
pg_restore --no-owner --use-list="$work_dir/restore.list" --file=- "$work_dir/archive.dump" |
  awk '
    copying { print; if ($0 == "\\.") copying = 0; next }
    /^COPY .* FROM stdin;$/ { copying = 1; print; next }
    /^ALTER TABLE ONLY .* ALTER COLUMN .* SET \(pg_attver=[0-9]+\);$/ { next }
    { print }
  ' > "$work_dir/restore.sql"

psql --dbname="$RESTORE_DB_URL" --no-psqlrc --single-transaction --set=ON_ERROR_STOP=1 \
  --file="$work_dir/restore.sql"
