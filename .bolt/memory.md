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
- **Fingerprint prompt placement**: "Enable fingerprint login?" card appears on the **wallet home screen after a password login** — never on the landing page — and only if not already enabled or permanently declined.

## Decisions, constraints & rationale

- **Fingerprint login** via `expo-local-authentication` + `expo-secure-store`, now backed by a **per-account, per-device DB record** (user ID + device identifier + enabled status + credential reference + timestamps):
  - Enable / Not now / **Don't show again** (persisted per-account; other accounts on the same device still get asked).
  - Enabling triggers the native biometric prompt; the fingerprint never leaves the device; a device-bound credential reference is kept in secure storage.
  - Once enabled, app opens with biometric unlock during splash; cancel/fail falls back to normal login.
  - After enabling, the stored "last account" record includes the fingerprint flag so the welcome-back sheet offers fingerprint next time.
  - **Device revocation**: removing a device in Device Management makes its fingerprint unlock refuse immediately (unlock checks the device session list first). Limitation: the Supabase access token on that device only expires on its own schedule; password change remains the safest path for a stolen device.
  - Profile → Security has a Fingerprint toggle; enabling and disabling both require biometric confirmation.
  - Biometrics are device-only; not exercisable in the web preview (needs Expo Go / device build).
- Auth wired to **Supabase Auth** (register, login, email confirmation, logout, password reset). Sessions persist on native via encrypted secure storage (fixed "Supabase request failed" after restart).
- Name/phone stored as Supabase signup **Auth metadata**; a custom private `profiles` table migration was **rejected by the project's DB permissions** — do not assume schema changes. Old accounts are backfilled at login via a security-definer function without overwriting real data (shows proper name/phone/₦0.00).
- **DB security hardening applied (migration, done — do not redo)**:
  - `handle_new_user` signup trigger no longer callable via the public API (execute revoked from public/anon).
  - `*_own_*` functions (wallet funding, transfers, profile, biometric flag, device sessions) reviewed: owner-scoped via `auth.uid()`, tables not directly client-writable — correct as-is; scanner flags are informational.
  - Blanket client write grants on `device_sessions` stripped to read-only for defense in depth.
  - `paystack_webhook_events` is fully locked down (RLS, zero policies/grants to client roles; only service role writes) — documented so the advisor stops flagging it.
- Row-level access: each user accesses only their own record; no credentials in code or memory.
- Supabase client init is crash-proof (guarded env access on web).
- `backend/` folder holds server-side code incl. Supabase Edge Functions guidance. **Database is already integrated — never re-provision or reconnect Supabase.**
- Local asset preloading (logo + hero) for unstable networks; prefer bundled local assets for critical visuals.
- Android permissions declared in app config: biometrics/fingerprint and camera (QR scanning).
- Registration password rules stricter than original; old users can still log in.
- Type check and web build/export pass (verified after latest changes).

## Open questions & assumptions

- Dedicated user-profile table still pending DB permission changes or external Supabase setup.
- Canonical casing assumed as "Softypay".
- Fingerprint flow not yet verified on a real device (web preview lacks fingerprint hardware); full animation polish may need iteration.
- Pending user actions: rebrand/reset-link allowlisting in Supabase dashboard (Emails & Templates, URL Configuration); confirm `PAYSTACK_SECRET_KEY` / `PAYSTACK_WEBHOOK_SECRET` exist under Edge Functions → Secrets (references only — no values stored here).