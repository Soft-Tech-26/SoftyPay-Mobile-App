# Project memory

## Product intent & audience

- Softypay — consumer mobile wallet for Nigerian users ("Your money. Your freedom."), Expo (React Native) + web, Supabase backend (already integrated; never re-provision).
- Core flows: landing → register/login → wallet home; fingerprint login on mobile; send money, withdraw, receive, airtime/data/TV/electricity, QR scan & pay, transaction history, KYC verification (BVN/NIN/both), rich profile and settings areas.
- Notifications feed, welcome-back login remembering the last user, and Terms & Privacy legal pages (Settings → About) are now part of the product.

## Brand personality & voice

- Brand name **Softypay** everywhere; voice: simple, secure, empowering, Nigerian-local.
- ₦ (naira) currency formatting.

## Visual design & UX direction

- Brand color/button blue brightened from deep navy to a friendlier blue — keep the lighter blue for primary buttons and accents.
- Softypay branding ("S" logo) on every page header, splash and loader; logo drawn directly in brand blue with white S so it can't render white-on-white.
- Theme colors must be painted before first render (fixes icons/text appearing white/invisible initially).
- Landing/hero: full-screen background image to app edges (absolutely positioned local image, not `ImageBackground`), centered branding, marketing copy on translucent high-contrast panel, actions anchored bottom; padding-top (safe-area insets) not margin-top on landing/login/registration.
- Welcome-back login sheet: saved avatar photo (or initials fallback), name, masked phone/email; fingerprint auto-prompt if enabled; "Switch Account" for other users.
- Wallet home: weekly "This week" spending, real balance, bill-pay row (Airtime, Data, TV, Electricity), QR access card, recent-activity list; bell icon with red unread-count badge.
- Notifications page: feed with icon, amount/sender, time, unread dot; opening marks all read; back arrow (not bell) in back position.
- Personal QR card opens full-size QR modal with Download + Share.
- Forms: inline red errors under inputs with red border (no global error box); live password checklist; searchable dropdowns with "Choose" placeholders.
- All strings inside `<Text>`; assets preloaded; blue "S" monogram fallback for logo.
- Theme: System default by default, dark mode live-updates; Themes page fully functional (System/Light/Dark, instant switch).
- Every screen must have a working back/cancel button; visible pressed/hover states on cards.
- Animations expected across screens: press-scale + springy check-marks on theme options, eased slide-up entrances on new pages; ongoing ask for more smoothness.
- Fingerprint enable prompt on wallet home after password login only, per-account, respects "Don't show again".

## Decisions, constraints & rationale

- Notifications: DB-created alerts on wallet fundings/incoming transfers, outgoing transfers/withdrawals, successful bill payments, and first-time device sign-in (advising password change/device removal). Dedup logic prevents repeats; unread count drives home badge.
- Remembered user: profile picture, name, phone, email stored on device at login; password logins also pick up saved picture.
- True device-level push (closed-app banners) deferred — requires native build with push tokens; in-app feed covers web preview and open states.
- Fingerprint via `expo-local-authentication` + `expo-secure-store`, per-account per-device DB records; biometrics device-only (not testable in web preview); unlock checks device session list first so Device Management revocation refuses instantly (token expiry lag noted — password change safest for stolen device); Profile → Security toggle requires biometric confirmation both ways.
- Auth on Supabase (register/login/email confirm/logout/reset); sessions persist via encrypted secure storage on native; profile fields save to DB (backfill via security-definer function at login); custom `profiles` table migration was rejected by DB permissions.
- DB hardening migration done — do not redo: signup trigger execute revoked from public; owner-scoped functions correct; `device_sessions` read-only to client; `paystack_webhook_events` locked to service role.
- No credentials in code or memory; secrets (Paystack keys) live in Edge Functions → Secrets (reference only).
- Send money uses 10-digit account number (email still allowed) with bank select; direct bank-account sends route to Withdraw.
- `backend/` holds server-side/Edge Functions guidance.
- Type check and web build/export verified passing after latest batch.

## Open questions & assumptions

- Live camera scanning, fingerprint confirmation, and notification behavior unverified on real hardware (web preview limits).
- Device push tokens/native build for closed-app banners not yet addressed.
- Rebrand/reset-link allowlisting pending in Supabase dashboard; Paystack secrets existence unconfirmed (names only).
- Whether legal pages' content needs review/approval by the user is unconfirmed.
- Default assumption: "Softypay" casing; web preview can't exercise biometrics/camera/push.