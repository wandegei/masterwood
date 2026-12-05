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
- Supabase CLI for database development
- Docker-compatible runtime for the local Supabase stack

## Run the frontend locally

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

### Important: production migration history is not yet reconciled

I inspected the production project directly. The Supabase migration list currently returns no recorded migration entries. The live database does contain the nine application tables, RLS policies, storage policies, and the security-hardening changes.

There is also a material difference between the live database and the committed SQL files: production has active-only public read policies for categories and products, and a public site-settings read policy. The initial SQL creates broad read policies, while the hardening SQL removes those policies but does not create the active-only replacements. Those live policies were therefore created outside the committed migration history.

For these reasons, the two existing migration files are not yet a complete, verified rebuild of production. Do not run supabase db push, supabase db reset --remote, or supabase db reset locally expecting it to recreate the production schema. Do not execute either SQL file manually against production.

### Safe next migration steps

1. Take a fresh database backup.
2. Use the Supabase CLI to pull a schema baseline from the live project into a separate review branch/worktree. Review the generated SQL carefully, including policies, functions, triggers, storage policies, extensions, grants, and bucket configuration.
3. Compare the generated baseline against the two existing SQL files. Decide which files are historical records and which should be the canonical baseline for a clean database. Preserve the history and explain any superseded migrations; do not silently rewrite migrations that may have been used elsewhere.
4. Test the proposed baseline on a disposable local Supabase stack and verify that public active catalogue reads, admin access, customer submissions, and private request-file access match production.
5. Only after the baseline and migration history are reconciled, use supabase migration list --remote and supabase db push --dry-run --remote to review any proposed production changes.
6. Apply production migrations only after the dry run is understood, the backup is confirmed, and the change is approved.

Supabase CLI v3 targets the local stack by default for database commands. Use --remote explicitly when intentionally targeting a hosted project, and never use remote reset commands on production.

Create future migration files with the CLI:

~~~bash
supabase migration new describe_your_change
~~~

Test each change locally, commit the migration, and coordinate one person to deploy each approved production change.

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
