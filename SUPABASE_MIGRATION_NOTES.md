# Masterwood Supabase migration status

The application is a React + Vite frontend deployed through Vercel. Supabase is the intended backend for Auth, Postgres, and Storage.

## Current repository state

- The browser client reads VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
- src/api/base44Client.js is a compatibility adapter implemented with @supabase/supabase-js. Existing application modules still call its Base44-shaped API.
- The repository contains an initial schema migration and a later security-hardening migration.
- The security hardening was applied directly to the production Supabase project and verified before its SQL was committed to GitHub.
- Some Base44-named compatibility files, entity JSONC definitions, old configuration, and Base44-hosted asset URLs remain. Audit each before removing it.

## Verified production migration status

The connected production Supabase project currently reports an empty migration-history list. Its live database does contain the nine application tables, RLS policies, storage policies, and the previously applied security hardening.

The committed SQL files do not yet reproduce the complete live policy state. In particular, the live database has active-only public SELECT policies for categories and products, plus a public SELECT policy for site_settings. The initial schema migration creates older broad-read policies; the security migration drops those policies but does not create the live replacements.

Therefore, the current migrations are not yet a verified clean-install baseline. Do not run supabase db push, supabase db reset --remote, or supabase db reset expecting them to recreate production accurately. Do not execute the two SQL files manually against production.

## Recommended baseline recovery

1. Take a fresh production database backup.
2. Use the Supabase CLI to pull a schema baseline from the live project in a separate review branch/worktree.
3. Review the generated SQL for tables, constraints, RLS policies, functions, triggers, storage policies, grants, extensions, and buckets.
4. Reconcile the generated baseline with the two committed SQL files. Preserve existing migration history and document superseded files rather than silently rewriting migrations.
5. Test a clean local stack and verify catalogue reads, admin access, customer submissions, and private request-file access.
6. Inspect remote migration history and review supabase db push --dry-run --remote before any approved production deployment.

The Supabase CLI v3 uses the local stack by default for database commands. Use --remote explicitly for hosted database operations. Never use remote reset commands on production.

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
