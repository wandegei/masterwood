# Masterwood

Masterwood is a React + Vite application deployed on Vercel and connected to Supabase for authentication, Postgres, and file storage.

## Technology

- React 18 and Vite
- Supabase via @supabase/supabase-js
- Tailwind CSS and Radix UI components
- Vercel hosting with SPA route rewrites

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- Supabase CLI for database development (optional for frontend-only work)
- Docker-compatible runtime for the local Supabase stack

## Run locally

1. Clone the repository and open its root directory.
2. Install the exact locked dependencies:

   ~~~bash
   npm ci
   ~~~

3. Copy .env.example to .env.local and enter the Supabase project URL and publishable key.
4. Start the frontend:

   ~~~bash
   npm run dev
   ~~~

5. Open the local URL printed by Vite (normally http://localhost:5173).

Useful checks:

~~~bash
npm run build
npm run lint
npm run typecheck
~~~

The production build is written to dist/.

## Environment variables

| Variable | Purpose |
| --- | --- |
| VITE_SUPABASE_URL | Supabase project URL |
| VITE_SUPABASE_PUBLISHABLE_KEY | Supabase publishable key for the browser |

Set these variables in Vercel under Project → Settings → Environment Variables for the environments that need them. Redeploy after changing environment variables.

Never place a Supabase service_role key, secret key, database password, or access token in a VITE_* variable or commit it to Git. The .env.example file contains placeholders only.

## Supabase project and migrations

The production Supabase project reference is xdkztbibypmaexvgsvib. Local CLI settings are in supabase/config.toml.

To authenticate, link the project, and inspect migration history:

~~~bash
supabase login
supabase link
supabase migration list --remote
~~~

Choose the Masterwood production project when prompted. Listing migration history is read-only.

### Important: reconcile production migration history before pushing

The repository contains two SQL migrations:

- supabase/migrations/202612030001_initial_schema.sql — original tables, functions, triggers, RLS, and storage policies.
- supabase/migrations/20261205120000_harden_rls_and_function_privileges.sql — records security hardening that was already applied directly to production and verified.

The production database was changed outside the CLI migration-history workflow. The fact that these files exist in Git does not prove their timestamps are recorded as applied in the remote supabase_migrations.schema_migrations table.

Do not run supabase db push, supabase db reset --remote, or either SQL file manually against production until the live schema and remote migration history have been inspected and reconciled.

Before any production migration deployment:

1. Take a database backup.
2. Inspect remote migration history and compare the live tables, policies, functions, triggers, and storage policies with both committed migrations.
3. If the live database already contains the changes, reconcile the migration history deliberately. Do not re-execute the SQL just to create history.
4. Review supabase db push --dry-run --remote and investigate any unexpected proposed changes.
5. Only after review and approval, apply the intended migrations with supabase db push --remote.

For a disposable local development database:

~~~bash
supabase start
supabase db reset
~~~

This replays migrations against the local stack and resets that local database. Never use remote reset commands on production.

Create future migration files with the CLI:

~~~bash
supabase migration new describe_your_change
~~~

Test locally, commit the migration, and coordinate one person to deploy each approved production change.

## Application migration notes

The frontend includes a Supabase-backed compatibility adapter at src/api/base44Client.js. Existing screens still use familiar Base44-shaped entity and auth method names through this adapter.

Some legacy Base44-named files, entity definitions, and configuration remain in the repository. Their presence does not prove that the production website still uses the Base44 hosted backend. Audit every remaining reference before deleting legacy files.

See SUPABASE_MIGRATION.md for known gaps and the production-readiness checklist.

## Vercel deployment

vercel.json configures:

- Build command: npm run build
- Output directory: dist
- SPA rewrite to index.html for client-side routes

Connect this GitHub repository to Vercel and use master as the production branch. Add the two public Supabase environment variables in Vercel settings.

Use a separate Supabase project for untrusted preview deployments where possible. Do not point preview builds at production data unless that is intentional.

A successful Vercel build verifies compilation only. It does not prove that authentication, database permissions, uploads, checkout, or the full user journey work. Test those separately before release.

## Security reminders

- Keep Row Level Security enabled on all exposed tables.
- Use the publishable key in the browser; never expose service-role or secret keys.
- Enforce authorization in database policies or trusted server-side code, not only in browser checks.
- Validate prices, order totals, delivery charges, and payment status on a trusted server before accepting real payments.
- Keep customer request files private and issue signed URLs only to authorized users.
- Never commit .env.local, database passwords, tokens, or private credentials.
