# LUMO SCHOOL — Auth and founder activation setup

## Supabase Auth URL configuration

The Vercel preview branch `fix/lumo-auth-schema-dec04` has its own branch-scoped `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` entries copied from the existing LUMO preview configuration. New preview builds on this branch will therefore use the same LUMO backend.

In the Supabase project used by LUMO SCHOOL, open **Authentication → URL Configuration**.

Set the Site URL to the canonical production LUMO domain. Add these Redirect URLs:

- `https://lumo-school-mu.vercel.app/**`
- `https://lumo-school-matengbeh-innovation.vercel.app/**`
- `https://lumo-school-git-feat-platform-foundation-matengbeh-innovation.vercel.app/**`
- `https://lumo-school-*-matengbeh-innovation.vercel.app/**`

Keep local development URLs only if they are needed by the team. Do not set the Site URL to localhost for a hosted project.

The application sends the current trusted HTTPS host as `emailRedirectTo` for both school-owner and invited-user registration. Supabase still validates it against the Redirect URLs allow-list.

If the confirmation email template has a custom link, make sure it uses `{{ .RedirectTo }}` when a redirect is supplied, or the default `{{ .ConfirmationURL }}` link. See https://supabase.com/docs/guides/auth/redirect-urls.

## Founder activation Edge Function

Deploy the function from this repository:

```sh
supabase functions deploy initialize-founder
```

Set the function secret to the exact verified founder account email:

```sh
supabase secrets set LUMO_FOUNDER_EMAIL=founder@example.com
```

Use the founder's real account email in the command; do not commit it to the repository. Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions in hosted projects. The function checks the caller's verified email against `LUMO_FOUNDER_EMAIL`, sets the trusted `app_metadata.platform_role=founder`, and writes an audit record. The service-role key is never sent to the browser.

The function intentionally refuses activation if the email is unverified, the configured founder email is absent, or audit logging fails.

## Verification checklist

1. Confirm the Supabase project is the LUMO database before applying migrations.
2. Apply migrations in numeric order, checking the migration history after each step.
3. Deploy `initialize-founder`.
4. Confirm the Supabase Auth Site URL and Redirect URLs.
5. Test a new account confirmation on the production domain and on a preview domain.
6. Test invited student and teacher accounts with an email, password, and invitation code.
7. Verify that a school member cannot read another school's records.
8. Verify the founder role is present in `app_metadata`, not `user_metadata`.
