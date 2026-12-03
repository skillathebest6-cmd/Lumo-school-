# LUMO SCHOOL — technical foundation

## Current delivery
- Supabase client bootstrap and environment template.
- Multi-tenant schema for profiles, schools, school memberships, subscriptions, student records, parent links and teacher assignments.
- Role-scoped RLS policies, including teacher access restricted to assigned classes.
- Secure license issue/redeem database functions; only hashes are stored and codes are single-use.
- RLS policies that deny anonymous access and scope school access by membership.
- License durations are constrained to 3, 6 or 9 months.

## Important security notes
- This is a foundation migration, not a production-ready school platform.
- Never put the Supabase service-role key in frontend code, GitHub, or a VITE_ variable.
- Configure only the Supabase project URL and publishable/anon key as Vercel environment variables.
- Set `app_metadata.platform_role = super_admin` only through a trusted server/admin process. Users must never be able to grant themselves this role.
- Platform super-admin is controlled by trusted `auth.users.app_metadata.platform_role = super_admin`; never let a user set this field.
- License RPCs are security-definer functions guarded by the platform-admin claim. Store only hashes and show the plain code once.
- Each future school-owned table must include `school_id`, enable RLS, and verify membership. Test cross-school isolation before real data is entered.

## Supabase setup
1. Open Supabase Dashboard → SQL Editor → New query.
2. Run migrations `0001_platform_foundation.sql`, `0002_role_scope_and_licenses.sql`, then `0003_hierarchical_school_management.sql` in order.
3. In Project Settings → API, copy the Project URL and publishable (or anon) key.
4. Add them to Vercel → Project Settings → Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Redeploy after the environment variables are saved.

## Not included yet
No real login screens, school registration workflow, license generator UI, payment processing, or academic modules have been enabled in this commit. Stripe and Chariow remain postponed by product decision.
