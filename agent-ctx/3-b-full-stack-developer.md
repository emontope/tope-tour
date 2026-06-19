# Task 3-b: Admin Panel Frontend

## Summary
Built 13 files in src/components/admin/ covering all 11 admin sections (Dashboard, Tournaments, Transactions, Users, Mail, Redeem Codes, Promo Codes, Banners, Subscriptions, Settings, Activity Log) plus a main container (AdminApp) and responsive nav (AdminSidebar).

## Files
- _helpers.ts — formatters, color constants, IconType
- AdminApp.tsx — container with sticky glass header + responsive nav + AnimatePresence transitions + /api/auth/me sync
- AdminSidebar.tsx — 11 nav items, vertical (md+) / horizontal (mobile)
- AdminDashboard.tsx — 5 stat cards + Quick Actions + Recent Activity
- AdminTournaments.tsx — filter tabs + search + glass cards + create/edit/players dialogs + reveal/complete/cancel/duplicate/delete
- AdminTransactions.tsx — filter tabs + search + color-coded tx cards + approve/reject-with-reason
- AdminUsers.tsx — filter tabs + search + cards + detail/edit/ban/balance dialogs + mail hand-off
- AdminMail.tsx — two-pane compose + sent with debounced user search
- AdminRedeemCodes.tsx — card grid + create/edit + delete alert
- AdminPromoCodes.tsx — card grid + create/edit + delete alert
- AdminBanners.tsx — image preview cards + announcement ticker editor + create/edit
- AdminSubscriptions.tsx — Pro/Max tabs + subscriber cards + issue dialog
- AdminSettings.tsx — permission-gated (superadmin-only) sections + sticky save
- AdminLogs.tsx — action filter dropdown + color-coded log cards + stats chips

## Tech
- Next.js 16 client components ('use client')
- shadcn/ui (Dialog, AlertDialog, Select, Switch, Input, Label, Textarea, Badge, Avatar, Skeleton, Progress, Button)
- Framer Motion (AnimatePresence keyed by adminTab for page-slide)
- Zustand store (adminTab, setAdminTab, user, patchUser)
- api helper for all REST calls
- useToast for all feedback
- useT() for English/Bengali i18n

## Status
- bun run lint → 0 errors, 0 warnings
- npx tsc --noEmit → 0 admin errors
- Did NOT modify page.tsx, layout.tsx, globals.css, or any backend file

## Integration note
Assemble in page.tsx:
Splash → (Login | Register) → (PlayerApp if user.role === "player" else AdminApp)

AdminApp will render whenever user.role is moderator/admin/superadmin.
