# SEOLnk

SEOLnk creates preview, alias, rotating, expiring, and password-protected links. It also provides bio pages, campaigns, and link analytics.

## Local setup

1. Install the locked dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local`. Enter your Supabase project URL, publishable or anon key, and server secret or service-role key. Keep the server key in `.env.local` or your hosting provider’s server environment.
3. Set up the database using the instructions below.
4. Run `npm run dev` and open [localhost:3000](http://localhost:3000).

For Google sign-in, enable the Google provider in Supabase Auth and add your local and deployed `/auth/callback` URLs to the redirect allow list. For deployment, set `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_SITE_URL` to the public site origin and configure the environment before building. When Google Safe Browsing is configured, the app screens submitted URLs. Without the key, the app validates HTTP and HTTPS URLs and displays that screening is unavailable.

## Supabase database

For a new Supabase database, run the scripts in this order in the Supabase SQL Editor or against a development project with PostgreSQL tooling.

1. `supabase_cards.sql`
2. `supabase_setup.sql`
3. `supabase_rotator.sql`
4. `supabase_auth.sql`
5. `supabase_add_views.sql`
6. `supabase_analytics.sql`
7. `supabase_rotator_analytics.sql`
8. `supabase_expiring_links.sql`
9. `supabase_password_links.sql`
10. `supabase_custom_aliases.sql`
11. `supabase_campaigns.sql`
12. `supabase_quick_links.sql`
13. `supabase_bio_links.sql`
14. `supabase_harden_access.sql`

For an existing SEOLnk database with all feature tables, apply the latest `supabase_harden_access.sql`. It adds missing bio columns for schedules, password protection, and other optional bio features, updates permissions, provides the transactional rotator function, and adds the private `contact_messages` table. Support staff can read submissions in the Supabase Table Editor. The contact form confirms receipt after Supabase saves the message.

## Checks

Run `npm run lint` and `npm run build` before deployment.
