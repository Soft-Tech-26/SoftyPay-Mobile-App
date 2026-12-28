# Project memory

## Product intent & audience

- Softypay is a consumer mobile wallet app targeting users in Nigeria ("Your money. Your freedom." / "Simple. Secure. Nigerian."), built with Expo (React Native), also builds for web.
- Core flows: landing → registration/login → wallet home; optional fingerprint login on mobile.

## Brand personality & voice

- Brand name **Softypay** everywhere (wordmark, app name, slug, login copy, wallet screens, favicon).
- Voice: simple, secure, empowering, locally relevant to Nigerian users.

## Visual design & UX direction

- Landing/hero artwork is a **full-screen background** reaching app edges; avoid isolated image cards and offset gaps.
- Mobile-app-style landing: centered branding, hero image as main visual, marketing copy on a **high-contrast translucent panel**, Create Account / Login actions anchored at the bottom.
- Prefer translucent dark/high-contrast overlays over imagery; avoid raw text-on-image.
- App icon and favicon use the user's first reference image (transport/payment themed).
- Wallet home: weekly spending overview ("This week"), real wallet balance (demo balance removed), QR access card, recent activity.
- Animations/transitions are expected throughout (splash + auth transitions exist so far).
- Hero background uses an absolutely positioned local image (not `ImageBackground`) to avoid deprecation warning.
- All string content must be wrapped in `<Text>` components — raw text nodes crash React Native rendering.
- **Logo must always render**: preload critical assets at app start; each logo instance self-checks and falls back to a blue "S" monogram if the image fails.
- **Form validation UX pattern** (registration + login): inline red errors under the offending input with red border; no global error box. Email needs "@" and "."; phone exactly 11 digits; account-type picker has neutral "Choose account" placeholder; password requires 8+ chars with uppercase, lowercase, number, special char shown as a live ticking checklist; confirm-password must match.

## Decisions, constraints & rationale

- **Fingerprint login implemented** via `expo-local-authentication` + `expo-secure-store`:
  - After every password login, users without fingerprint see a card: "Enable fingerprint login?" with Enable / Not now / **Don't show again** (persisted per-account; other accounts on the same device still get asked).
  - Enabling triggers the native biometric prompt; the fingerprint never leaves the device — stored success alone is not backend proof; a device-bound credential/token is kept in secure storage.
  - Once enabled, app opens with biometric unlock during splash; cancel/fail falls back to normal login.
  - Profile → Security has a Fingerprint toggle: enabling and disabling both require a biometric confirmation.
  - Biometrics are device-only; not exercisable in the web preview (needs Expo Go / device build).
- Auth wired to **Supabase Auth** (register, login, email confirmation, logout, password reset). Sessions now persist on native via encrypted secure storage — fixed the "Supabase request failed" error after login (previously in-memory session lost on restart).
- Name/phone stored as Supabase signup **Auth metadata**; a custom private `profiles` table migration was **rejected by the project's DB permissions** — do not assume schema changes.
- **Old-account backfill**: a security-definer DB function runs at login to fill missing profile/wallet (from signup metadata) without overwriting real data; old accounts show proper name/phone/₦0.00 balance.
- Row-level access: each user accesses only their own record; no credentials in code or memory.
- Supabase client init is crash-proof (guarded env access on web).
- `backend/` folder holds server-side code incl. Supabase Edge Functions guidance.
- Local asset preloading (logo + hero) for unstable networks; prefer bundled local assets for critical visuals.
- Android permissions declared in app config: biometrics/fingerprint and camera (QR scanning).
- Registration password rules stricter than original; old users can still log in.
- Type check and web build/export pass.

## Open questions & assumptions

- Dedicated user-profile table still pending DB permission changes or external Supabase setup.
- Canonical casing assumed as "Softypay".
- Fingerprint flow not yet verified on a real device; only splash/auth transitions exist — full animation polish may need iteration.
- Pending user actions: rebrand/reset-link allowlisting in Supabase dashboard (Emails & Templates, URL Configuration); confirm `PAYSTACK_SECRET_KEY` / `PAYSTACK_WEBHOOK_SECRET` exist under Edge Functions → Secrets (references only — no values stored here).