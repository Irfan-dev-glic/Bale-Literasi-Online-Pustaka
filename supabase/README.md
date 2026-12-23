# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

## Active migrations and legacy SQL

`migrations/` contains the active schema. For a fresh project, run the timestamped migrations in order (skip the `todos` migration if it was already applied). The `20261224000003_rls_and_seed.sql` migration inserts the sample catalog data.

`legacy/` archives the incompatible `001`–`005` migrations and their seed. Do not apply them to the current schema: they use columns such as `books.kategori`, while the current schema uses `books.category`. If the legacy schema was already applied, back up the database and plan a data migration before applying the active schema; moving these files does not change existing tables or migration history.


[Supabase](https://supabase.com) is an open source Postgres development platform.
