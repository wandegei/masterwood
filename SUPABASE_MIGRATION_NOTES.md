# Masterwood Supabase migration status

The application is a React + Vite frontend deployed through Vercel. Supabase is the intended backend for Auth, Postgres, and Storage.

## Current repository state

- The browser client reads VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
- src/api/base44Client.js is a compatibility adapter implemented with @supabase/supabase-js. Existing application modules still call its Base44-shaped API.
- The repository contains an initial schema migration and a later security-hardening migration.
- The security hardening was applied directly to the production Supabase project and verified before its SQL was committed to GitHub.
- Some Base44-named compatibility files, entity JSONC definitions, old configuration, and Base44-hosted asset URLs remain. Audit each before removing it.

## Database migrations — production warning

Files in supabase/migrations/:

1. 202612030001_initial_schema.sql — initial tables, functions, triggers, RLS policies, and storage policies.
2. 20261205120000_harden_rls_and_function_privileges.sql — security changes already applied to production.

The production database was initially configured outside the Supabase CLI migration-history workflow. Do not assume that the remote supabase_migrations.schema_migrations table contains either timestamp. Do not blindly run supabase db push or execute these SQL files again against production.

Before using the CLI to deploy migrations:

1. Take a database backup.
2. Inspect remote history with supabase migration list --remote.
3. Compare the live schema, RLS policies, functions, triggers, and storage policies against the committed migrations.
4. Reconcile migration history only after confirming which migrations are already reflected in the live database. Do not re-run SQL merely to create history.
5. Review supabase db push --dry-run --remote and resolve any unexpected changes before a production write.

For a disposable local database, use supabase start and supabase db reset. This resets the local database only. Never reset the hosted production database.

## Frontend environment

Copy .env.example to .env.local and supply:

~~~env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
~~~

Never put a service-role or secret key in browser code or a VITE_* variable.

## Remaining production-readiness work

- Complete a source-wide audit of compatibility-adapter call sites and remove the Base44 compatibility layer only after every dependent screen is migrated.
- Replace or complete the legacy custom MFA screens using supported Supabase Auth MFA flows.
- Move remaining Base44-hosted images/assets to an owned asset host or Supabase Storage.
- Export, reconcile, and verify any customer/catalogue data and files that still exist only in Base44.
- Verify order pricing, delivery charges, payment status, and payment-provider callbacks on a trusted server before processing real payments.
- Test anonymous, normal authenticated, and admin access paths, including storage upload/download policies.
- Verify production and preview environment variables separately in Vercel.

See the root README for the developer workflow and safe deployment procedure.
