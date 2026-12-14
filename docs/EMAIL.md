# Email

HOA Bud sends two kinds of email:

| Email | Sent by | Delivered through |
| --- | --- | --- |
| Confirm sign-up, reset password, magic link, email change | Supabase Auth | Resend SMTP (hosted) / Mailpit (local) |
| Workspace invitations | The app (`lib/email/index.ts`) | Resend API |

Both use [Resend](https://resend.com). One Resend account and one verified domain cover both.

## 1. Set up Resend

1. Create a Resend account and add your sending domain (for example `mail.yourdomain.com`) under **Domains**. Add the DNS records it shows (SPF, DKIM, and optionally DMARC) and wait until the domain shows **Verified**.
2. Create an API key under **API Keys** with **Sending access**, limited to that domain. Copy it once; Resend does not show it again.
3. Pick the sender address, for example `HOA Bud <notifications@mail.yourdomain.com>`. It must be on the verified domain.

## 2. App environment variables

Set these on the app host (Vercel, Coolify, …), never in tracked files:

| Variable | Example | Notes |
| --- | --- | --- |
| `RESEND_API_KEY` | `re_…` | Server-only. When blank, invitation emails are skipped (the invitation is still created; share `/invite/<id>` yourself). |
| `EMAIL_FROM` | `HOA Bud <notifications@mail.yourdomain.com>` | Must be on the verified Resend domain. |
| `NEXT_PUBLIC_APP_URL` | `https://app.yourdomain.com` | Used for invitation links (`/invite/<id>`) and auth redirects (`/auth/callback`). No trailing slash. |

`sendInvitationEmail()` returns `{ sent: false, reason }` instead of throwing when the key or sender is missing or Resend rejects the message, so callers can show the reason.

## 3. Connect Supabase Auth to Resend (hosted project)

Supabase's built-in mailer is for testing only (a few emails per hour, to team members only). In the Supabase dashboard for the hosted project:

1. **Authentication → Emails → SMTP Settings**: enable **Custom SMTP** and enter:
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: your Resend API key
   - Sender email: the verified address, e.g. `notifications@mail.yourdomain.com`
   - Sender name: `HOA Bud`
2. **Authentication → Rate Limits**: raise **Rate limit for sending emails** (the default after enabling custom SMTP is low) to fit your expected sign-ups.
3. **Authentication → URL Configuration**:
   - **Site URL**: your app URL, e.g. `https://app.yourdomain.com`. The recovery and magic-link templates build their links from it.
   - **Redirect URLs**: add `https://app.yourdomain.com/auth/callback` (and `http://localhost:3000/auth/callback` for local testing against the hosted project, plus any preview domains such as `https://*-yourteam.vercel.app/auth/callback`).
4. **Authentication → Providers → Email**: keep **Confirm email** on. Invitations require a confirmed email before they can be accepted.

## 4. Auth email templates

Branded templates live in `supabase/templates/`:

| File | Dashboard template | Subject |
| --- | --- | --- |
| `confirmation.html` | Confirm signup | Confirm your HOA Bud account |
| `recovery.html` | Reset password | Reset your HOA Bud password |
| `magic_link.html` | Magic link | Your HOA Bud sign-in link |
| `email_change.html` | Change email address | Confirm your new HOA Bud email |

For the hosted project, open **Authentication → Emails → Templates**, select each template, set the subject from the table, and paste the file's contents into the body. (Or apply them with `supabase config push` if the project is linked; `supabase/config.toml` references them under `[auth.email.template.*]`.)

How the links work, all landing on `app/auth/callback/route.ts`:

- **Confirm signup** and **email change** use `{{ .ConfirmationURL }}`. Supabase verifies the token and redirects to the `emailRedirectTo` the app passed (`<APP_URL>/auth/callback?next=…`) with a PKCE `code`, which the callback exchanges for a session. This keeps the `next` path (for example an `/invite/<id>` page). If the link is opened in a different browser the code exchange fails, but the email is already confirmed, so the user is sent to `/login` with a notice to sign in.
- **Reset password** and **magic link** use `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=…`. The callback calls `verifyOtp`, which works in any browser (people often open reset emails on their phone). Recovery lands on `/reset-password`.

The callback only redirects to same-origin paths (`safeRedirectPath`), defaulting to `/chat`.

## 5. Local development

The local stack (`npm run db:start`) does not send real email. Everything Supabase Auth sends goes to Mailpit at <http://127.0.0.1:54324>.

- The templates in `supabase/templates/` are loaded by `supabase start`; after editing them or `config.toml`, run `supabase stop && supabase start`.
- Local `site_url` is `http://127.0.0.1:3000` and email confirmation is off (`enable_confirmations = false`), so sign-up signs you in immediately. If you run the app on another port, open the Mailpit link and change the host/port to match, or update `[auth] site_url` and `additional_redirect_urls` in `supabase/config.toml`.
- Invitation emails are skipped locally unless you set `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local` (Resend has no local sink; use a real inbox you control). Without them, open `/invite/<id>` directly to test acceptance.
- To send local auth email through Resend instead of Mailpit, uncomment `[auth.email.smtp]` in `supabase/config.toml`, export `RESEND_API_KEY`, and restart the stack.

## Checklist before launch

- [ ] Resend domain verified; API key created with sending access
- [ ] `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_APP_URL` set on the app host
- [ ] Supabase custom SMTP enabled with the Resend credentials
- [ ] Site URL and `/auth/callback` redirect URL set
- [ ] Four templates pasted with their subjects
- [ ] Email rate limit raised
- [ ] Test: sign up, confirm, reset password, invite a teammate and accept
