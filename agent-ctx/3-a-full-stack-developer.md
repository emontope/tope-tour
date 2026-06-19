# Task 3-a — Player App Frontend (Tope Tour)

## Scope
Built the entire PLAYER APP frontend as reusable React components in
`src/components/player/`. The integration agent will assemble these into
`src/app/page.tsx` later (splash → login/register → PlayerApp based on auth).

## Files created (12 components)
1. `SplashScreen.tsx` — full-screen logo with `animate-logo-spin`, theme-aware gradient background, Framer Motion fade-out, auto-advances after 1.5s.
2. `SlideToVerify.tsx` — reusable drag-to-verify slider using pointer events (mouse+touch), 92% threshold, locked state with checkmark, max-width tracked in state to avoid ref-during-render lint.
3. `LoginScreen.tsx` — `SIGN IN` 32px navy title, decorative mist-gray corner circles, glass card with `card-slide-up` animation, AtSign/Lock icons, navy `#0B0D55` button with `btn-glow`, blue `#00518E` links, show/hide pwd toggle, 3 demo account quick-fill buttons, wrong-password shake + toast. API: `POST /api/auth/login`.
4. `RegisterScreen.tsx` — same visual language, all required fields + phone (optional), password mismatch validation, success → toast + switch to login. API: `POST /api/auth/register`.
5. `BottomNav.tsx` — fixed glass-strong bar with 5 custom SVG icons; Trophy is elevated/centered (`-translate-y-3`) with circular ring; navy `#0B0D55` active color + animated dot indicator (Framer `layoutId`).
6. `HomeScreen.tsx` — banner carousel (5s auto-rotate, AnimatePresence), balance mini-card top-right (tappable → wallet), horizontal match-type tabs (ALL/BR/CS/LW/1v1) with `#0B0D55` active fill + layoutId underline, glass match cards with staggered `stat-pop` animation (delay = idx × 0.15s), map/date/time/prize/entry with custom icons, slots progress bar, JOIN/JOINED/FULL state, room ID reveal section when joined + roomRevealed, JOIN opens glass confirm dialog. APIs: `/api/banners`, `/api/tournaments`, `/api/tournaments/[id]/join`.
7. `WalletScreen.tsx` — premium gradient visa card with shine animation (premium-card-bg), `RefreshIcon` toggles ৳ ↔ $ currency, DEPOSIT/WITHDRAW buttons, last-5 transactions list with colored status dots and tt-scroll. **DepositDialog** has 5-step stepper (bKash|Nagad → number+copy → amount+promo → txId → slide-verify). **WithdrawDialog** has 4-step stepper (method → number+copy → amount+phone → slide-verify). Both validate minDeposit (৳20) / minWithdraw (৳50) from settings, submit to `POST /api/transactions`.
8. `LeaderboardScreen.tsx` — top-3 podium with reordered 2-1-3 layout, gold/silver/bronze borders, CrownIcon on 1st, larger avatar + `-translate-y-8` for #1, stat-pop stagger. Ranked list 4th+ with avatar/initials, Pro/Max badges, tt-scroll. API: `/api/leaderboard`.
9. `HistoryScreen.tsx` — MATCH HISTORY cards (tournament name, type badge, map with MapPinIcon, status badge colored by result, kills/position/prizeWon, room info if revealed). TXD HISTORY rows (colored dot + amount + method + status). Both use tt-scroll + glass cards. API: `/api/history`.
10. `ProfileScreen.tsx` — avatar + name + Pro/Max badge (badge-glow / badge-max), stats row (balance, totalMatches, currentPlan), free-user subscription upgrade cards (৳500 Pro, ৳1000 Max), menu items (Redeem, Themes, Mail [pro/max only], Dark Mode switch [default theme only], Language বাংলা|English, Help/Support → Telegram, Logout). Dialogs:
    - **RedeemDialog** → input + Apply → `POST /api/redeem-codes/redeem`, updates balance.
    - **ThemesDialog** → 2-col grid of 6 themes with color swatches, lock icon for locked, checkmark for selected, APPLY triggers `setThemeApplying(id)` for 5s then `setTheme(id)` + PATCH profile.
    - **MailDialog** (pro/max) → fetches `/api/mail`, expand-on-tap, marks read.
    - **UpgradeDialog** → 3-step payment flow (method → number → txId + slide-verify) → `POST /api/subscriptions`.
    - **Logout confirm** → `POST /api/auth/logout` then `logout()`.
11. `ThemeApplyOverlay.tsx` — full-screen gradient overlay with theme-specific 2D character animation (Spider-Man swing, Lambo zoom, Garou starburst) + 5s loading bar, then clears `themeApplying`.
12. `PlayerApp.tsx` — main container with sticky announcement ticker (horizontal marquee, dismissible), tab content with `animate-page-slide` + Framer AnimatePresence keyed by `playerTab`, fixed `BottomNav`, mounts `ThemeApplyOverlay`.

## Design rules followed
- Mobile-first: `max-w-md mx-auto` for player app, full height, `pb-28` to clear bottom nav.
- Liquid glass everywhere: `.glass` for cards, `.glass-strong` for dialogs.
- Brand colors: `#0B0D55` navy (buttons, active states), `#00518E` blue (links), `#B0B0B0` ash (inactive), `#D9D9D9` mist (decorative).
- No emojis in UI — all icons from `src/components/icons.tsx`.
- Framer Motion for enter/exit + layout transitions; CSS animations (logo-spin, card-slide-up, stat-pop, page-slide, badge-glow, premium-card-bg, slide-track) for in-element motion.
- Loading: `Skeleton` with `skeleton-shimmer` for async data.
- Errors/success: `useToast` everywhere.
- i18n: every user-facing string goes through `useT()`.
- Currency: `formatTaka` / `formatUSD` via `toggleCurrency`, conversion ৳110 = $1.
- Sticky footer: `BottomNav` is `fixed bottom-0`, content has `pb-28`.

## Lint fixes applied
- Refactored SlideToVerify to track `max` in state instead of ref (avoids `react-hooks/refs` violation).
- Refactored RedeemDialog/MailDialog/UpgradeDialog to extract form/list into child components that mount fresh inside `DialogContent` (avoids `react-hooks/set-state-in-effect` violation).
- Removed `setVisible` duplication in ThemeApplyOverlay (derived `visible` directly from `themeApplying !== null`).
- Removed unused eslint-disable directives for `@next/next/no-img-element` (not enabled in project config).

## Lint result
```
$ bun run lint
$ eslint .
```
**0 errors, 0 warnings.**

## APIs used
- `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/tournaments`, `POST /api/tournaments/[id]/join`
- `GET /api/transactions`, `POST /api/transactions`
- `GET /api/leaderboard`
- `GET /api/history`
- `GET /api/banners`, `GET /api/settings`
- `GET /api/mail`, `POST /api/mail/[id]/read`
- `POST /api/redeem-codes/redeem`
- `POST /api/subscriptions`
- `PATCH /api/users/profile`

## Notes for integration agent
- `PlayerApp` assumes the user is already logged in (the integration layer should gate on `useAppStore.user`).
- `SplashScreen` takes an `onDone` callback; integration decides when to advance (after 1.5s auto + auth check).
- `LoginScreen` calls `setUser(user, token)` + `setSplashDone(true)` on success — the integration layer can then route to PlayerApp.
- `RegisterScreen` calls `setSplashDone(true)` + `onSwitchToLogin()` on success — does NOT auto-login.
- All components are `'use client'`.
- Components do not touch `page.tsx`, `layout.tsx`, `globals.css`, or any backend file.
