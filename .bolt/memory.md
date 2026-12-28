# Project memory

## Product intent & audience

- Softypay is a consumer mobile wallet app targeting users in Nigeria ("Your money. Your freedom." / "Simple. Secure. Nigerian."), built with Expo (React Native), also builds for web.
- Core flows: landing → registration/login → wallet home.

## Brand personality & voice

- Brand name **Softypay** everywhere (wordmark, app name, slug, login copy, wallet screens, favicon).
- Voice: simple, secure, empowering, locally relevant to Nigerian users.

## Visual design & UX direction

- Landing/hero artwork is a **full-screen background** reaching app edges — hero image must fill the entire phone screen top to bottom ("contain the screen", not show only half the image); avoid isolated image cards and offset gaps.
- Mobile-app-style landing: centered branding, hero image as main visual, marketing copy on a **high-contrast translucent panel** over the image, Create Account / Login actions anchored at the bottom.
- Prefer translucent dark/high-contrast overlays over imagery; avoid raw text-on-image.
- App icon and favicon use the user's first reference image (transport/payment themed).
- Wallet home: weekly spending overview ("This week"), balance info, QR access card, recent activity.
- **Animations/transitions are expected throughout the app** (splash + auth screen transitions exist); keep motion consistent across screens.
- Hero background uses an absolutely positioned local image (not `ImageBackground`) to avoid the deprecation warning.
- All string content must be wrapped in `<Text>` components — raw text nodes crash React Native rendering.
- **Logo must always render**: preload critical assets at app start; each logo instance self-checks and falls back to a blue "S" monogram mark if the image ever fails — no empty gaps in loaders, landing, or headers.
- **Form validation UX pattern** (registration + login): inline red error messages directly under the offending input; the input's border turns red on error; no shared/global error box. Email requires "@" and "."; phone must be exactly 11 digits; account-type picker starts as neutral "Choose account" placeholder and errors if unselected; password requires 8+ chars with uppercase, lowercase, number, and special sign, shown as a **live checklist under the field** that ticks each rule green as met; confirm-password must match password; login applies the same red-border treatment.

## Decisions, constraints & rationale

- Auth is wired to **Supabase Auth**: registration, login, email confirmation handling, logout.
- Name/phone stored as Supabase signup **Auth metadata**; a custom private `profiles` table migration was **rejected by the project's database permissions** — do not assume schema changes can be applied.
- Row-level access: each signed-in user can only access their own record; keep auth/session handling secure (no credentials in code or memory).
- **Supabase client initialization is crash-proof** (guarded against missing browser env values) — do not reintroduce unguarded env access on web.
- **A `backend/` folder exists** as the home for all server-side code, including guidance for Supabase Edge Functions.
- **Local asset preloading** (logo + hero image) used because of slow/failed loading on unstable networks; prefer bundled local assets over remote images for critical visuals. Logo loading was further hardened (module-level preloaded source + per-instance fallback) after repeated "logo doesn't load" reports.
- Registration password rules are stricter than the original implementation (special sign now required); pre-existing users registered under old rules can still log in.
- Type checking and web build/export pass.

## Open questions & assumptions

- Whether a dedicated user-profile table will be allowed later (needs DB permission changes or external Supabase setup).
- Canonical casing assumed as "Softypay".
- Live-preview behavior (animations, asset loading speed) not directly verified in the user's environment — earlier 404s came from the Expo preview tunnel, not app code.
- Full animation polish across all screens may need further iteration; only splash/auth transitions exist so far.