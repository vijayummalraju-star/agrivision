# Database

Supabase database source of truth.

- `migrations/` — ordered SQL schema, security, and policy migrations
- `seed.sql` — local development seed data
- `config.toml` — Supabase local development configuration

Use `npx supabase db reset --workdir database` for a local reset.