# Project memory

## Product intent & audience

- Softypay — consumer mobile wallet for Nigerian users ("Your money. Your freedom."), Expo (React Native) + web, Supabase backend (already integrated; never re-provision).
- Core flows: landing → register/login → wallet home; fingerprint login on mobile; send money, withdraw, receive, airtime/data/TV/electricity, QR scan & pay, transaction history, KYC verification (BVN/NIN/both), rich profile and settings areas.

## Brand personality & voice

- Brand name **Softypay** everywhere; voice: simple, secure, empowering, Nigerian-local.
- ₦ (naira) currency formatting.

## Visual design & UX direction

- Landing/hero: full-screen background image to app edges (absolutely positioned local image, not `ImageBackground`), centered branding, marketing copy on translucent high-contrast panel, actions anchored bottom; use padding-top (safe-area insets) not margin-top on landing/login/registration.
- Wallet home: weekly "This week" spending, real balance, bill-pay row (Airtime, Data, TV, Electricity), QR access card, recent-activity/transaction list (fundings, transfers, withdrawals).
- Personal QR card opens full-size QR modal with Download (photos on native, file on web) + Share.
- Forms: inline red errors under inputs with red border (no global error box); live password checklist; searchable dropdowns with "Choose" placeholders (e.g., 22-bank list, KYC id-type picker).
- All strings inside `<Text>`; assets preloaded at start; logo self-checks with blue "S" monogram fallback.
- Theme: System default by default, dark mode live-updates; Themes page works.
- Add-money/withdraw cards need visible pressed/hover states; all back/cancel buttons must actually navigate.
- Animations/transitions expected across screens (splash, auth, entry animations on new screens); more smoothness is an ongoing ask.
- Fingerprint enable prompt lives on wallet home after password login only (never landing), per-account, respects "Don't show again".

## Decisions, constraints & rationale

- Fingerprint via `expo-local-authentication` + `expo-secure-store`, backed by per-account per-device DB records; biometrics device-only (not testable in web preview); unlock checks device session list first so Device Management revocation refuses instantly (token expiry lag noted — password change safest for stolen device); Profile → Security toggle requires biometric confirmation both ways.
- Auth on Supabase (register/login/email confirm/logout/reset); sessions persist via encrypted secure storage on native; name/phone in Auth metadata — custom `profiles` table migration was rejected by DB permissions, but profile fields now save to DB per latest work (backfill via security-definer function at login).
- DB hardening migration done — do not redo: signup trigger execute revoked from public; owner-scoped functions correct as-is; `device_sessions` client grants read-only; `paystack_webhook_events` fully locked to service role (advisor flags are informational).
- No credentials in code or memory; secrets (Paystack keys) live in Edge Functions → Secrets (reference only).
- Scan & Pay: camera "duplicate key" crash fixed; gallery decode, Enter-ID sheet (account no. or email), flip camera, cancel/close all work; "My QR code" jumps to Receive.
- Send money uses 10-digit account number (email still allowed) with bank select; direct bank-account sends route to Withdraw.
- `backend/` holds server-side/Edge Functions guidance.
- Type check and web build/export verified passing after latest batch.

## Open questions & assumptions

- Live camera scanning and fingerprint confirmation unverified on real hardware (web preview limits).
- Rebrand/reset-link allowlisting pending in Supabase dashboard (Emails & Templates, URL Configuration); Paystack secrets existence unconfirmed (names only, no values).
- Theme persistence across restarts and Settings-hub subpages (security questions, device details, login/payment settings, feedback, about) not yet device-tested.
- Default assumption: "Softypay" casing; web preview can't exercise biometrics/camera.