# Woodmaster: Base44 → Supabase migration

## Current status
- Supabase project URL and publishable key supplied by the project owner.
- Initial schema and baseline RLS/storage policies are prepared in `supabase/migrations/202612030001_initial_schema.sql`.
- Frontend has not yet been switched: the existing app still imports Base44 in authentication, data access, uploads and MFA flows.

## 1. Configure local environment
Create `.env.local` at the project root:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Use the supplied project URL and publishable key. Do not commit `.env.local`.

## 2. Apply the schema
In Supabase Dashboard → SQL Editor → New query, paste and run the migration SQL. Review the SQL before applying it to a production database.

## 3. Create the first administrator
1. Register the intended administrator through the app after Supabase Auth is connected, or create the user in Authentication → Users.
2. Copy that user's UUID.
3. Run this SQL with the real UUID (replace the placeholder):

```sql
update public.profiles
set role = 'admin'
where id = '00000000-0000-0000-0000-000000000000';
```

Do not make a public signup form assign the `admin` role. Admin role changes must be performed by a trusted administrator.

## 4. Auth configuration
In Authentication → URL Configuration, set the production Site URL and add local and production redirect URLs. Configure Google OAuth only if the app currently needs Google sign-in. Configure email templates and SMTP before relying on production email confirmation/password reset.

## 5. Important migration work still required
- Replace `@base44/sdk` calls in pages, contexts and admin components with Supabase queries.
- Replace Base44 auth APIs and MFA with Supabase Auth / MFA APIs.
- Replace Base44 public/private upload and signed URL APIs with Supabase Storage.
- Export and import existing Base44 records and files before production cutover.
- Review and tighten public insert policies with server-side validation/rate limiting. Do not expose privileged operations in browser code.
- Verify checkout pricing on a trusted server/Edge Function; never trust client-submitted totals or product prices.

## Tables created
`profiles`, `categories`, `products`, `orders`, `enquiries`, `custom_requests`, `projects`, `site_settings`, `staff_access`.

## Storage buckets created
`product-images` (public), `project-images` (public), `request-files` (private).

## Frontend client starter
A Supabase client is provided at `src/lib/supabase.js`. The app's existing Base44 imports remain in place intentionally for now: switching the client alone would break the app because Base44 entity, auth, upload and MFA methods have different APIs. Migrate those call sites in coordinated steps and remove `@base44/sdk` only after the last Base44 dependency is gone.
