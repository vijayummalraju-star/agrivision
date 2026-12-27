# Backend

Supabase Edge Functions and server-side logic live here.

- `functions/` — Edge Function entry points, shared server code, and Deno tests

Deploy functions from this directory with the Supabase CLI after linking the project:
`npx supabase functions deploy <function-name> --workdir backend`

Database migrations and seed data are maintained separately in `database/`.