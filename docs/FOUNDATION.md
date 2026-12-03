# LUMO SCHOOL — technical foundation

## Current delivery
- Supabase client bootstrap and environment template.
- Initial multi-tenant schema for profiles, schools, school memberships and license codes.
- RLS policies that deny anonymous access and scope school access by membership.
- License durations are constrained to 3, 6 or 9 months.

## Important security notes
- This is a foundation migration, not a production-ready school platform.
- Never put the Supabase service-role key in frontend code, GitHub, or a VITE_ variable.
- Configure only the Supabase project URL and publishable/anon key as Vercel environment variables.
- Set `app_metadata.platform_role = super_admin` only through a trusted server/admin process. Users must never be able to grant themselves this role.
- License code generation and redemption must be implemented in a trusted server-side Edge Function. Store only hashes, and show the plain code once.
- Each future school-owned table must include `school_id`, enable RLS, and verify membership. Test cross-school isolation before real data is entered.

## Supabase setup
1. Open Supabase Dashboard → SQL Editor → New query.
2. Paste and run `supabase/migrations/0001_platform_foundation.sql`.
3. In Project Settings → API, copy the Project URL and publishable (or anon) key.
4. Add them to Vercel → Project Settings → Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Redeploy after the environment variables are saved.

## Not included yet
No real login screens, school registration workflow, license generator UI, payment processing, or academic modules have been enabled in this commit. Stripe and Chariow remain postponed by product decision.
