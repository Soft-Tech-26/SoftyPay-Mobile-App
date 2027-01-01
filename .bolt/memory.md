# Project memory

## Product intent & audience

- Softypay — consumer mobile wallet for Nigerian users ("Your money. Your freedom."), Expo (React Native) + web, Supabase backend (already integrated; never re-provision).
- Core flows: landing → register/login → wallet home; fingerprint login on mobile; send money, withdraw, receive, airtime/data/TV/electricity, QR scan & pay, transaction history, KYC verification (BVN/NIN/both), rich profile and settings areas.
- Notifications feed, welcome-back login remembering the last user, and Terms & Privacy legal pages (Settings → About) are part of the product.

## Brand personality & voice

- Brand name **Softypay** everywhere; voice: simple, secure, empowering, Nigerian-local.
- ₦ (naira) currency formatting.

## Visual design & UX direction

- Real logo image must render in every page header, loader, and QR card — not the "S" fallback. Logo sits on a small white rounded tile; blue "S" monogram only as automatic fallback.
- Header "Softypay" wordmark uses the theme's dark heading color on all pages; landing page uses white version over the hero photo.
- Header icons use the friendly light blue — not dark navy — across all screens.
- Brand blue is the lighter/friendlier blue for primary buttons and accents.
- Theme colors painted before first render; dark mode must carry through: landing hero panel becomes near-black translucent with light text (white panel in light mode), floating bottom nav dock uses dark panel with adaptive borders/labels, wordmark stays visible in both themes.
- Landing/hero: full-screen background image to app edges (absolutely positioned local image, not `ImageBackground`), centered branding, marketing copy ("SIMPLE. SECURE. NIGERIAN." etc.) on a translucent high-contrast panel, actions anchored bottom; padding-top (safe-area insets) not margin-top on landing/login/registration.
- Welcome-back login sheet: saved avatar photo (or initials fallback), name, masked phone/email; fingerprint auto-prompt if enabled; "Switch Account" for other users.
- Wallet home: weekly "This week" spending, real balance, bill-pay row, QR access card, recent-activity list; bell icon with red unread-count badge.
- Notifications page: feed with icon, amount/sender, time, unread dot; opening marks all read; back arrow in back position.
- Personal QR card opens full-size QR modal with Download + Share.
- Forms: inline red errors under inputs with red border; live password checklist; searchable dropdowns with "Choose" placeholders.
- All strings inside `<Text>`; assets preloaded.
- Every screen must have a working back/cancel button; visible pressed/hover states on cards.
- Animations expected: press-scale + springy check-marks on theme options, eased slide-up entrances; ongoing ask for more smoothness.

## Decisions, constraints & rationale

- Theme architecture fixed after bug: the root layout previously remounted the whole app on every theme change, causing (a) loaded profile data resetting to "--" when navigating after login, and (b) Themes page toggles appearing unresponsive. Now themes repaint in place with no remount — screens keep state; theme switches are instant. Themes page no longer re-applies theme on mount.
- System Default theme: saved choice read at startup (no wrong-theme flash), follows device light/dark live, syncs across browser tabs. Browsers show no permission popup for theme detection — silent tracking.
- Some visuals intentionally stay fixed: initial splash screen and decorative fixed-color screens (e.g. fund-wallet illustrations) don't flip with theme.
- Notifications: DB-created alerts on fundings/incoming transfers, outgoing transfers/withdrawals, bill payments, first-time device sign-in. Dedup logic prevents repeats; unread count drives home badge.
- Remembered user: profile picture, name, phone, email stored on device at login.
- True device-level push (closed-app banners) deferred — requires native build with push tokens; in-app feed covers web preview and open states.
- Fingerprint via `expo-local-authentication` + `expo-secure-store`, per-account per-device DB records; biometrics device-only; unlock checks device session list first so Device Management revocation refuses instantly (token expiry lag noted); Security toggle requires biometric confirmation both ways.
- Auth on Supabase (register/login/email confirm/logout/reset); sessions persist via encrypted secure storage on native; profile fields backfill via security-definer function at login; custom `profiles` table migration was rejected by DB permissions.
- DB hardening migration done — do not redo: signup trigger execute revoked from public; owner-scoped functions correct; `device_sessions` read-only to client; `paystack_webhook_events` locked to service role.
- No credentials in code or memory; secrets (Paystack keys) live in Edge Functions → Secrets (reference only).
- Send money uses 10-digit account number (email still allowed) with bank select; direct bank-account sends route to Withdraw.
- `backend/` holds server-side/Edge Functions guidance.
- Type check and web build/export verified passing after latest batch (theme remount fix, dark landing panel, dark nav dock).

## Open questions & assumptions

- User hasn't yet confirmed the landing dark panel, dark nav dock, and instant theme switching look right in preview.
- Live camera scanning, fingerprint confirmation, and notification behavior unverified on real hardware (web preview limits).
- Device push tokens/native build for closed-app banners not yet addressed.
- Rebrand/reset-link allowlisting pending in Supabase dashboard; Paystack secrets existence unconfirmed (names only).
- Whether legal pages' content needs user review/approval is unconfirmed.
- Default assumptions: "Softypay" casing; web preview can't exercise biometrics/camera/push or OS theme-permission prompts.