# Task 12-profile — Work Record

**Agent**: full-stack-developer
**Task**: Add copy-to-clipboard fields to Profile screen + implement referral/promo code auto-apply from URL parameters

## Previous agents' work I relied on
- Task 1: Foundation — Zustand store with `useT`, `useToast` from `@/hooks/use-toast`, i18n keys (`success`, `error`, `copy`, `copiedToClipboard`, `done`, `reward`, `codeApplied`, `username`, `roomId`, `roomPassword`, `autoHideIn`, `roomAccessWarning`).
- Task 9 (integration): Referral dialog, RoomAccessModal, RegisterScreen, WalletScreen / DepositDialog all already existed.
- A reusable `CopyField` component already exists at `src/components/CopyField.tsx` exporting both the default `CopyField` and a `copyToClipboard` utility. It renders label + value + copy button, supports `mono` and `sensitive` (blur-until-reveal) variants, shows its own toast via `useToast`, and manages its own `copied`/`revealed` state.

## Work performed

### Task 1 — CopyField in ReferralDialog (ProfileScreen.tsx)
- Imported `CopyField` from `@/components/CopyField`.
- In `ReferralContent`: removed the manual `copied` state and `handleCopy` function (manual `navigator.clipboard` + textarea fallback).
- Removed the `<Button>` "Copy Code" row underneath the large referral code display.
- Added `<CopyField label={t("referralCode")} value={data.referralCode} mono />` directly below the gradient display card so users still see the big code plus a one-tap copy row.
- Added a per-referred-user `<CopyField label={t("username")} value={u.username} mono />` inside each row of the referred users list (width-constrained to `w-28 shrink-0` so it fits alongside the avatar + name).
- Removed the now-unused `CopyIcon` import from `@/components/icons` (kept `CheckIcon` which is still used by ThemesDialog).

### Task 2 — CopyField in RoomAccessModal.tsx
- Replaced the entire custom copy logic (idCopied, passCopied, passwordRevealed states, `copyToClipboard` helper, two manual copy buttons, and manual blur-on-click reveal UI) with two CopyField instances:
  - `<CopyField label={t("roomId")} value={roomId} mono />`
  - `<CopyField label={t("roomPassword")} value={roomPassword} mono sensitive />`
- Kept the 30-second auto-hide countdown (`secondsLeft`, `timerRef`, the interval effect) intact.
- Kept the `roomAccessWarning` security warning footer.
- Removed the now-unused imports (`CopyIcon`, `CheckIcon`, `useToast`).

### Task 3 — Referral code auto-apply from URL (RegisterScreen.tsx)
- Added `useEffect` to React imports.
- Added a mount-only effect that reads `?ref=` from `window.location.search`, uppercases it, and calls `setReferralCode(...)` so the referral field is pre-filled when a user lands on the register screen via a referral link.

### Task 4 — Promo code auto-apply from URL (WalletScreen.tsx)
- Inside `DepositDialog`'s existing `useEffect(() => { if (open) { ... } })` block, added a URL check for `?promo=`. If present, uppercases and calls `setPromo(...)` AFTER the regular reset, so the auto-filled value wins.
- This means a user arriving at the wallet with `?promo=SUMMER50` in the URL will see the promo pre-filled the first time they open the deposit dialog.

### Task 5 — CopyField in redeem success flow (ProfileScreen.tsx)
- Refactored `handleRedeem` in the parent `ProfileScreen` to return `{ success: boolean; reward?: number }` instead of `void`, and removed the `setRedeemOpen(false)` auto-close so the dialog stays open to display the success state.
- Updated `RedeemDialog` and `RedeemForm` prop types accordingly.
- Added a `success` state inside `RedeemForm` (`{ code: string; reward: number } | null`). When set, the form switches to a success view:
  - A gradient card with a CheckIcon, "Success" label, and "{codeApplied}{reward}" description (matching the toast text).
  - A `<CopyField label={t("redeemCode")} value={success.code} mono />` so the user can copy/share the code they just used.
  - A "Done" button calling `onDone` (which calls `onOpenChange(false)` to close).
- The success state is reset automatically the next time the dialog opens, because `DialogPortal` only renders its content while `open` is true (the component remounts fresh).
- The toast with the reward amount is still fired by `handleRedeem` as before.

## Files modified
- `src/components/player/ProfileScreen.tsx` (Tasks 1 + 5)
- `src/components/player/RoomAccessModal.tsx` (Task 2)
- `src/components/player/RegisterScreen.tsx` (Task 3)
- `src/components/player/WalletScreen.tsx` (Task 4)

## Lint
- `bun run lint` → exit 0, no errors.
- No backend/API files were modified.
- `src/components/CopyField.tsx` was NOT modified.
