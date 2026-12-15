# Auth Providers (OAuth & Email Sign-In Links)

HOA Bud supports three ways to sign in or create an account on `/login` and `/signup`:

| Method | Supabase provider / API | Notes |
| --- | --- | --- |
| Google | `signInWithOAuth({ provider: "google" })` | Gmail & Google Workspace accounts |
| Microsoft | `signInWithOAuth({ provider: "azure", options: { scopes: "email profile openid" } })` | Outlook, Hotmail & Microsoft 365 accounts |
| Apple | `signInWithOAuth({ provider: "apple" })` | Sign in with Apple (iCloud / Hide My Email) |
| Facebook | `signInWithOAuth({ provider: "facebook" })` | Facebook accounts with email permission |
| Email sign-in link | `signInWithOtp({ email, options: { emailRedirectTo, shouldCreateUser: true } })` | One-click passwordless link delivered via Supabase Auth email |
| Email & password | `signInWithPassword` / `signUp` | Classic email + password sign-in |

If an OAuth provider is not enabled yet in Supabase (for example in local development without provider keys), clicking its button checks `/auth/v1/settings` first and shows an inline Bold Buddy notice instead of redirecting to a raw Supabase error page.

---

## 1. Redirect URLs (required for every provider)

There are **two** redirect URLs involved in OAuth:

1. **Provider → Supabase Auth callback** (enter this in Google, Microsoft, Apple, and Facebook developer consoles):
   - Production: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - Local Supabase: `http://127.0.0.1:54321/auth/v1/callback`
2. **Supabase Auth → HOA Bud app callback** (allow-list this in Supabase Dashboard and `supabase/config.toml`):
   - Production: `https://hoabud.com/auth/callback` (replace with your production origin)
   - Preview / staging: `https://<your-preview-domain>/auth/callback`
   - Local dev: `http://localhost:3200/auth/callback` and `http://127.0.0.1:3200/auth/callback`

In the Supabase Dashboard, open **Authentication → URL Configuration**:
- Set **Site URL** to your primary app URL (e.g. `https://hoabud.com`).
- Under **Redirect URLs**, add `/auth/callback` for every environment (`https://hoabud.com/auth/callback`, `http://localhost:3200/auth/callback`, etc.).

### Post-callback routing (`app/auth/callback/route.ts`)

After exchanging the PKCE `code` or verifying `token_hash` + `type`:
- `ensureUserProfile(user)` creates or updates the user's row in `profiles`.
- If `next` is `/invite/<id>`, `/welcome`, or `/reset-password`, that destination is preserved so invitation acceptance and recovery flows work end-to-end.
- Otherwise, users who already belong to an organization go to `next` (defaulting to `/dashboard`), and brand-new OAuth / Magic Link users with no organization go straight to `/welcome`.

---

## 2. Production setup (Supabase Dashboard)

Open **Authentication → Sign In / Providers** in your hosted Supabase project and configure each provider below.

### Google (`google`)

1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → OAuth consent screen**.
   - Configure the app name (`HOA Bud`), support email, and authorized domain.
   - Add scopes: `.../auth/userinfo.email`, `.../auth/userinfo.profile`, `openid`.
2. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
   - Application type: **Web application**.
   - Authorized JavaScript origins: `https://hoabud.com` (and `http://localhost:3200` for local testing).
   - Authorized redirect URIs: `https://<your-project-ref>.supabase.co/auth/v1/callback`.
3. Copy the **Client ID** and **Client Secret** into **Supabase Dashboard → Authentication → Providers → Google**, toggle **Enable Sign in with Google**, and click **Save**.

### Microsoft / Azure (`azure`)

1. Open [Microsoft Entra admin center](https://entra.microsoft.com/) (or Azure Portal → **Microsoft Entra ID → App registrations → New registration**).
   - Name: `HOA Bud`.
   - Supported account types: **Accounts in any organizational directory and personal Microsoft accounts** (recommended so both Microsoft 365 board emails and `@outlook.com` / `@hotmail.com` work).
   - Redirect URI (Web): `https://<your-project-ref>.supabase.co/auth/v1/callback`.
2. Copy the **Application (client) ID**.
3. Open **Certificates & secrets → New client secret**, copy the secret **Value** (not the Secret ID).
4. Open **API permissions** and verify Microsoft Graph delegated permissions include `email`, `profile`, and `openid` (HOA Bud requests `scopes: "email profile openid"`).
5. In **Supabase Dashboard → Authentication → Providers → Azure**:
   - Toggle **Enable Sign in with Azure**.
   - Paste **Application (client) ID** and **Secret Value**.
   - Leave **Azure Tenant URL** blank for multi-tenant + personal accounts (`common`), or set `https://login.microsoftonline.com/<tenant-id>` for single-tenant use.
   - Click **Save**.

### Apple (`apple`)

1. In [Apple Developer](https://developer.apple.com/account/resources/identifiers/list):
   - Create or select an **App ID** with **Sign in with Apple** enabled.
   - Create a **Services ID** (e.g. `com.hoabud.web`), enable **Sign in with Apple**, and configure:
     - Domains and Subdomains: `<your-project-ref>.supabase.co` (and `hoabud.com`).
     - Return URLs: `https://<your-project-ref>.supabase.co/auth/v1/callback`.
2. Under **Keys**, create a new key with **Sign in with Apple** enabled, download the `.p8` file, and note the **Key ID** and your **Team ID**.
3. Generate the Apple OAuth **Client Secret JWT** signed with the `.p8` key (valid up to 6 months; Supabase documents the generator script and reminder to rotate before expiry).
4. In **Supabase Dashboard → Authentication → Providers → Apple**:
   - Toggle **Enable Sign in with Apple**.
   - **Client IDs**: your Services ID (e.g. `com.hoabud.web`).
   - **Secret Key (for OAuth)**: the generated JWT secret.
   - Click **Save**.

### Facebook (`facebook`)

1. In [Meta for Developers](https://developers.facebook.com/apps/):
   - Create a new app (Consumer / Authenticate and request data from users with Facebook Login).
   - Add the **Facebook Login** product.
   - Under **Facebook Login → Settings → Valid OAuth Redirect URIs**, add `https://<your-project-ref>.supabase.co/auth/v1/callback`.
   - Under **App Review → Permissions and Features**, ensure `email` and `public_profile` have **Advanced Access** before switching the app to **Live** mode.
2. Under **App Settings → Basic**, copy the **App ID** and **App Secret**.
3. In **Supabase Dashboard → Authentication → Providers → Facebook**:
   - Toggle **Enable Sign in with Facebook**.
   - Paste **Facebook client ID** (App ID) and **Facebook secret** (App Secret).
   - Click **Save**.

### Passwordless Email Sign-In Links (Magic Link)

1. In **Supabase Dashboard → Authentication → Providers → Email**, keep **Enable Email provider** on.
2. Follow [docs/EMAIL.md](./EMAIL.md) to configure Resend SMTP and paste `supabase/templates/magic_link.html` into **Authentication → Emails → Templates → Magic link**.
3. Ensure **Authentication → Rate Limits** is raised high enough for real sign-in traffic.

---

## 3. Local development (`supabase/config.toml`)

Local email sign-in links work out of the box with `npm run db:start` — sent links appear in Mailpit at <http://127.0.0.1:54324>.

To test OAuth providers against the local Supabase stack:

1. Verify `[auth]` in `supabase/config.toml` includes your local app port:
   ```toml
   [auth]
   site_url = "http://localhost:3200"
   additional_redirect_urls = ["http://localhost:3200/**", "http://127.0.0.1:3200/**"]
   ```
2. Add any providers you want to enable under `[auth.external.*]` in `supabase/config.toml`, using `env(...)` so secrets are never committed to Git:
   ```toml
   [auth.external.google]
   enabled = true
   client_id = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)"
   secret = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)"
   skip_nonce_check = false

   [auth.external.azure]
   enabled = true
   client_id = "env(SUPABASE_AUTH_EXTERNAL_AZURE_CLIENT_ID)"
   secret = "env(SUPABASE_AUTH_EXTERNAL_AZURE_SECRET)"
   url = "https://login.microsoftonline.com/common"

   [auth.external.apple]
   enabled = true
   client_id = "env(SUPABASE_AUTH_EXTERNAL_APPLE_CLIENT_ID)"
   secret = "env(SUPABASE_AUTH_EXTERNAL_APPLE_SECRET)"

   [auth.external.facebook]
   enabled = true
   client_id = "env(SUPABASE_AUTH_EXTERNAL_FACEBOOK_CLIENT_ID)"
   secret = "env(SUPABASE_AUTH_EXTERNAL_FACEBOOK_SECRET)"
   ```
3. Register `http://127.0.0.1:54321/auth/v1/callback` in the corresponding provider console (note: Apple requires HTTPS for its return URL, so test Apple against a hosted staging project or an HTTPS tunnel).
4. Export the matching environment variables in your shell and restart the local stack:
   ```bash
   supabase stop && supabase start
   ```

---

## 4. Launch checklist

- [ ] **Site URL** and `/auth/callback` **Redirect URLs** configured in Supabase Dashboard
- [ ] Google OAuth client created and enabled in Supabase
- [ ] Microsoft (Azure) app registration created with `email`, `profile`, `openid` and enabled in Supabase
- [ ] Apple Services ID + `.p8` JWT secret configured in Supabase (and calendar reminder set for 6-month JWT rotation)
- [ ] Facebook app live with `email` permission and enabled in Supabase
- [ ] Resend SMTP + `magic_link.html` template configured (see [docs/EMAIL.md](./EMAIL.md))
- [ ] Smoke-tested: existing org member lands on `/dashboard`, brand-new user lands on `/welcome`, and `/invite/<id>` redirects back to the invitation page
