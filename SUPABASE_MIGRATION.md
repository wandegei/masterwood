# Woodmaster: Base44 to Supabase migration (Phase 2)

This working copy has the first application integration layer in place. The original visual React/Vite application is retained.

## Included in this phase

- Supabase browser client configured from `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Compatibility adapter for the existing Product, Category, Order, Enquiry, CustomRequest, Project, SiteSettings and StaffAccess CRUD calls.
- Supabase email/password sign-in, sign-up OTP verification, Google OAuth, password reset email and password update.
- Supabase Storage adapters for public catalogue images and private custom-request attachments.
- `created_at` / `updated_at` mapped to the legacy UI's `created_date` / `updated_date` fields.
- Removed the Base44 Vite plugin and SDK dependencies from `package.json`.

## Local setup

1. Ensure `.env.local` has the two Vite variables. Do not rename them to `NEXT_PUBLIC_*`; this is a Vite app.
2. Run `npm install`.
3. Run `npm run dev` and test the public catalogue, product pages, contact form, custom request form and checkout.
4. Run `npm run build` before deploying.

## Supabase Auth configuration

In Supabase Dashboard > Authentication > URL Configuration:

- Site URL for local development: `http://localhost:5173`
- Redirect URL: `http://localhost:5173/**`
- Add the final production origin and its redirect wildcard before production deployment.

For the current Register page's six-digit code UI, configure Authentication > Email Templates > Confirm signup to include `{{ .Token }}`. If the project keeps the default confirmation-link template instead, the registration UI should be changed to a link-based confirmation flow before launch.

Enable Google under Authentication > Sign In / Providers and configure the Google OAuth client credentials and callback URL shown by Supabase.

## First administrator

1. Register the intended owner account through the application once email confirmation is configured.
2. In SQL Editor, replace the email below with that exact account email and run:

```sql
update public.profiles
set role = 'admin'
where lower(email) = lower('OWNER_EMAIL_HERE');

select id, email, role
from public.profiles
where lower(email) = lower('OWNER_EMAIL_HERE');
```

Do not expose a service-role or secret key in the browser. The publishable key is intended for browser use; authorization depends on the RLS policies and the protected profile role.

## Important items not yet production-migrated

- The old Base44 custom MFA management screens and endpoints need a dedicated migration to Supabase Auth TOTP MFA. Do not rely on the old Base44 MFA routes after removing Base44 hosting.
- Existing Base44-hosted static images in `src/data/sampleCatalog.js`, `Hero.jsx`, and `About.jsx` still point to `media.base44.com`. Move those files into Supabase Storage or another owned asset host before shutting down Base44.
- Existing Base44 customer and catalogue records have not been exported/imported. Export and reconcile those records before switching production traffic.
- Verify order totals and delivery fees server-side before taking real payments. The current public insert policy is a transitional baseline, not a payment-verification workflow.
- Test all RLS paths with an anonymous user, a normal authenticated user and the designated administrator before deployment.

## Safety

Do not run destructive SQL against production. Keep the Base44 app and data available until the Supabase version passes functional and security testing and the data migration is reconciled.
