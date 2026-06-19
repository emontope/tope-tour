# Task 7-admin — Refactor Admin Panel to Pure Tailwind (Remove All Glass)

## Summary
Refactored all 13 admin components + _helpers.ts to use pure Tailwind CSS with NO liquid glass effect, NO theme variables, NO hover-lift/btn-glow/animation classes. Admin panel now uses a clean, modern, professional SaaS-style design with neutral grays + blue primary.

## Files Modified (14 total)
- `src/components/admin/_helpers.ts` — added shared pure-Tailwind class string constants (CARD, DIALOG, INPUT, BTN_PRIMARY, BTN_SECONDARY, BTN_DANGER, BTN_SUCCESS, SUBTEXT, TEXT); kept hex color constants for reference (now unused by components)
- `src/components/admin/AdminApp.tsx` — header + layout: bg-white/dark:bg-gray-900 surfaces, blue-600 brand mark, no glass
- `src/components/admin/AdminSidebar.tsx` — vertical + horizontal nav: blue-600 active, gray-100/800 hover
- `src/components/admin/AdminDashboard.tsx` — 5 stat cards with tone-based Tailwind colors, quick actions, recent activity list
- `src/components/admin/AdminTournaments.tsx` — filter tabs, tournament cards, form/players dialogs — STATUS_BADGE Tailwind table
- `src/components/admin/AdminTransactions.tsx` — status/type colors as Tailwind class strings
- `src/components/admin/AdminUsers.tsx` — pro/role badges as Tailwind class strings; 4 dialogs (detail/edit/ban/balance) all converted
- `src/components/admin/AdminMail.tsx` — compose + sent panes — pure Tailwind, blue-600 send button
- `src/components/admin/AdminRedeemCodes.tsx` — status as Tailwind class, blue-600 progress bars
- `src/components/admin/AdminPromoCodes.tsx` — status as Tailwind class, blue-600 progress bars
- `src/components/admin/AdminBanners.tsx` — announcement editor + banner cards — pure Tailwind, blue-600 save
- `src/components/admin/AdminSubscriptions.tsx` — pro/max tabs (blue-600 / amber-500), subscriber cards, issue dialog
- `src/components/admin/AdminSettings.tsx` — section cards, toggle rows, sticky save (blue-600) — pure Tailwind
- `src/components/admin/AdminLogs.tsx` — filter card + log list with color-coded left border accents

## Key Replacement Patterns Applied
- `glass` / `glass-strong` → `bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-sm`
- `text-[var(--theme-text)]` → `text-gray-900 dark:text-gray-100`
- `text-[var(--theme-subtext)]` → `text-gray-500 dark:text-gray-400`
- `bg-black/5 dark:bg-white/10` → `bg-gray-100 dark:bg-gray-800`
- `border-black/5 dark:border-white/10` → `border-gray-200 dark:border-gray-800`
- `bg-white/40 dark:bg-white/5` → `bg-gray-50 dark:bg-gray-800/50`
- `style={{ color: NAVY }}` (headings) → `text-gray-900 dark:text-gray-100` (or `text-blue-600` for emphasis)
- `style={{ background: NAVY }}` (buttons) → `bg-blue-600 hover:bg-blue-700`
- `style={{ background: GREEN }}` (success) → `bg-green-600 hover:bg-green-700`
- `style={{ background: RED }}` (danger) → `bg-red-600 hover:bg-red-700`
- `style={{ background: GOLD }}` (max plan) → `bg-amber-500` (or amber-100/800 for badge)
- `style={{ background: BLUE }}` (pro plan) → `bg-blue-600` (or blue-100/800 for badge)
- `hover-lift` → `transition hover:shadow-md`
- `btn-glow` → removed (simple hover:bg-* transitions)
- `animate-page-slide` → removed (kept framer-motion slide transition only)
- `animate-stat-pop` → removed (kept staggered animationDelay inline style)
- `tt-scroll` → kept (scrollbar styling class is fine)

## Color Palette Used
- Primary: `blue-600` (replaces navy #0B0D55)
- Success/Approved/Active: `green-600` / `green-100/green-800` badges
- Danger/Rejected/Banned: `red-600` / `red-100/red-800` badges
- Warning/Pending: `amber-500/600` / `amber-100/amber-800` badges
- Pro plan: `blue-100/blue-800` badge
- Max plan: `amber-100/amber-800` badge
- Tournament type: `indigo-100/indigo-800` badge
- Transaction types: green/red/purple/cyan/blue badges
- User roles: superadmin=purple, admin=blue, moderator=cyan, player=gray
- Neutrals: gray-50 → gray-950

## Verification
- `bun run lint` → 0 errors, 0 warnings
- `npx tsc --noEmit` → 0 errors in src/ (only unrelated errors in examples/ and skills/ folders)
- `grep -rn "glass" src/components/admin/` → only one match: a comment in _helpers.ts ("NO glass") — no actual class usage
- No `hover-lift`, `btn-glow`, `animate-page-slide`, `animate-stat-pop`, `var(--theme-*)`, `bg-black/`, `bg-white/`, `border-black/`, `dark:bg-white/` remain in any admin component
- No inline `style={{ background: NAVY/BLUE/GREEN/AMBER/RED/GOLD }}` or `style={{ color: ... }}` with hex constants remain in any admin component
- Dev server recompiles cleanly (✓ Compiled in ~150-330ms), no runtime errors in dev.log

## What Was NOT Touched (per spec)
- `src/components/player/` files — player app stays as-is
- `src/app/globals.css` — already updated by prior task
- `src/app/page.tsx`, `src/app/layout.tsx`
- Any backend/API files
- shadcn/ui components in `src/components/ui/`

## Functionality Preserved
- All filters (status, type, action), search inputs
- All dialogs (create/edit/ban/balance/detail/issue/players/reject)
- All actions (approve, reject, ban, unban, kick, reveal, complete, cancel, duplicate, delete)
- All API calls
- All useT() translations
- All useAppStore state
- Dark mode (via dark: Tailwind variants; .dark class applied by ThemeApplier)
- Mobile responsive (sidebar on md+, horizontal scrollable tabs on mobile)
- AnimatePresence page transitions in AdminApp
