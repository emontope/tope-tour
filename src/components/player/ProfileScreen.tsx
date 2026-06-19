"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka, formatUSD } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  TicketIcon,
  PaletteIcon,
  MailIcon,
  GlobeIcon,
  CloudIcon,
  LogoutIcon,
  MoonIcon,
  SunIcon,
  RefreshIcon,
  CheckIcon,
  LockIcon,
  ArrowRightIcon,
  CrownIcon,
  GiftIcon,
} from "@/components/icons";
import { THEMES, canUseTheme, getThemeById } from "@/lib/themes";
import type { ThemeId, Mail, Settings, ProStatus } from "@/lib/types";
import SlideToVerify from "./SlideToVerify";
import CopyField from "@/components/CopyField";

const TAKA_PER_USD = 110;
function fmtAmount(taka: number, showUSD: boolean) {
  return showUSD ? formatUSD(taka / TAKA_PER_USD) : formatTaka(taka);
}

function getInitials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function fmtDate(iso: string, lang: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function fmtDateTime(iso: string, lang: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function ProfileScreen() {
  const t = useT();
  const { toast } = useToast();
  const user = useAppStore((s) => s.user);
  const language = useAppStore((s) => s.language);
  const showUSD = useAppStore((s) => s.showUSD);
  const theme = useAppStore((s) => s.theme);
  const darkMode = useAppStore((s) => s.darkMode);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setTheme = useAppStore((s) => s.setTheme);
  const setDarkMode = useAppStore((s) => s.setDarkMode);
  const setThemeApplying = useAppStore((s) => s.setThemeApplying);
  const patchUser = useAppStore((s) => s.patchUser);
  const updateBalance = useAppStore((s) => s.updateBalance);
  const logout = useAppStore((s) => s.logout);

  const [redeemOpen, setRedeemOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [mailOpen, setMailOpen] = useState(false);
  const [referralOpen, setReferralOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradePlan, setUpgradePlan] = useState<"pro" | "max">("pro");

  const [settings, setSettings] = useState<Settings | null>(null);
  useEffect(() => {
    api.get("/api/settings").then((s: any) => setSettings(s)).catch(() => {});
  }, []);

  const isProOrMax =
    user?.proStatus === "pro" || user?.proStatus === "max";
  const currentThemeMeta = getThemeById(theme);
  const darkModeAllowed = currentThemeMeta?.darkModeOnly !== true || theme === "default";

  const handleSetLanguage = async (lang: "en" | "bn") => {
    setLanguage(lang);
    try {
      await api.patch("/api/users/profile", { language: lang });
    } catch {
      // ignore
    }
  };

  const handleSetDarkMode = async (dark: boolean) => {
    if (!darkModeAllowed) {
      toast({
        title: t("error"),
        description: "Dark mode toggle only available for default theme",
        variant: "destructive",
      });
      return;
    }
    setDarkMode(dark);
    try {
      await api.patch("/api/users/profile", { darkMode: dark });
    } catch {
      // ignore
    }
  };

  const handleRedeem = async (
    code: string,
  ): Promise<{ success: boolean; reward?: number }> => {
    try {
      const res: any = await api.post("/api/redeem-codes/redeem", { code });
      toast({
        title: t("success"),
        description: `${t("codeApplied")}${res.reward}`,
      });
      if (typeof res.balance === "number") updateBalance(res.balance);
      return { success: true, reward: res.reward as number };
    } catch (err: any) {
      let msg = err?.message || t("codeInvalid");
      if (msg.includes("already")) msg = t("codeUsed");
      else if (msg.includes("expired")) msg = t("codeExpired");
      toast({ title: t("error"), description: msg, variant: "destructive" });
      return { success: false };
    }
  };

  const handleApplyTheme = async (themeId: ThemeId) => {
    const meta = getThemeById(themeId);
    if (!meta) return;
    if (!canUseTheme(meta, user?.proStatus || "free")) {
      setUpgradePlan(meta.requires === "max" ? "max" : "pro");
      setUpgradeOpen(true);
      return;
    }
    setThemesOpen(false);
    setThemeApplying(themeId);
    setTimeout(async () => {
      setThemeApplying(null);
      setTheme(themeId);
      // If theme is dark-mode-only, force dark mode on
      if (meta.darkModeOnly && !darkMode) {
        setDarkMode(true);
      }
      try {
        await api.patch("/api/users/profile", {
          theme: themeId,
          darkMode: meta.darkModeOnly ? true : darkMode,
        });
        patchUser({ theme: themeId });
      } catch {
        // ignore
      }
    }, 5000);
  };

  const handleUpgradeClick = (plan: "pro" | "max") => {
    setUpgradePlan(plan);
    setUpgradeOpen(true);
  };

  const handleLogout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {
      // ignore
    }
    logout();
    setLogoutOpen(false);
  };

  return (
    <div className="px-4 pb-28 pt-4">
      {/* Header card — neutral, not themed */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-neutral mb-5 rounded-2xl p-5"
      >
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white shadow-lg"
            style={{ background: "#2563EB" }}
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              getInitials(user?.name || "P")
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-lg font-black text-[var(--neutral-text)]">
                {user?.name}
              </h2>
              {user?.proStatus === "pro" && (
                <span
                  className="badge-glow rounded px-1.5 py-0.5 text-[9px] font-black text-white"
                  style={{ background: "#2563EB" }}
                >
                  PRO
                </span>
              )}
              {user?.proStatus === "max" && (
                <span className="badge-max rounded bg-gradient-to-r from-amber-400 to-yellow-500 px-1.5 py-0.5 text-[9px] font-black text-black">
                  MAX
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--neutral-text-secondary)]">
              <span>
                @{user?.username} · {user?.ttid}
              </span>
              {user?.referralCode && (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-[#2563EB]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2563EB]"
                  title={t("referralCode")}
                >
                  <GiftIcon size={10} />
                  {user.referralCode}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <StatBox
            label={t("balance")}
            value={fmtAmount(user?.balance ?? 0, showUSD)}
          />
          <StatBox label={t("totalMatches")} value={`${user?.totalMatches ?? 0}`} />
          <StatBox
            label={t("currentPlan")}
            value={user?.proStatus?.toUpperCase() || "FREE"}
            accent={
              user?.proStatus === "max"
                ? "#F59E0B"
                : user?.proStatus === "pro"
                  ? "#2563EB"
                  : "#9CA3AF"
            }
          />
        </div>

        {isProOrMax && user?.proExpiry && (
          <div className="mt-3 text-center text-[10px] text-[var(--neutral-text-secondary)]">
            {t("expiresOn")}: {fmtDate(user.proExpiry, language)}
          </div>
        )}
      </motion.div>

      {/* Subscription upgrade (free users only) */}
      {!isProOrMax && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5"
        >
          <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("subscriptionPlans")}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <UpgradeCard
              plan="pro"
              price={settings?.proPrice ?? 500}
              showUSD={showUSD}
              onUpgrade={() => handleUpgradeClick("pro")}
              t={t}
            />
            <UpgradeCard
              plan="max"
              price={settings?.maxPrice ?? 1000}
              showUSD={showUSD}
              onUpgrade={() => handleUpgradeClick("max")}
              t={t}
            />
          </div>
        </motion.div>
      )}

      {/* Menu items */}
      <div className="space-y-2">
        <MenuItem
          Icon={TicketIcon}
          label={t("redeemCode")}
          onClick={() => setRedeemOpen(true)}
          accent="#2563EB"
        />
        <MenuItem
          Icon={GiftIcon}
          label={t("referralCode")}
          onClick={() => setReferralOpen(true)}
          accent="#2563EB"
          rightLabel={user?.referralCode}
        />
        <MenuItem
          Icon={PaletteIcon}
          label={t("themes")}
          onClick={() => setThemesOpen(true)}
          accent={currentThemeMeta?.colors.primary}
          rightLabel={
            language === "bn"
              ? currentThemeMeta?.nameBn
              : currentThemeMeta?.name
          }
        />
        {isProOrMax && (
          <MenuItem
            Icon={MailIcon}
            label={t("mail")}
            onClick={() => setMailOpen(true)}
            accent="#0B0D55"
          />
        )}
        <MenuItem
          Icon={darkMode ? MoonIcon : SunIcon}
          label={t("darkMode")}
          accent="#2563EB"
          rightElement={
            <Switch
              checked={darkMode}
              onCheckedChange={handleSetDarkMode}
              disabled={!darkModeAllowed}
              aria-label={t("darkMode")}
            />
          }
        />
        <MenuItem
          Icon={GlobeIcon}
          label={t("language")}
          accent="#2563EB"
          rightElement={
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => handleSetLanguage("bn")}
                className={`rounded-md px-2 py-1 text-xs font-bold ${
                  language === "bn"
                    ? "bg-[#2563EB] text-white"
                    : "text-[var(--neutral-text-secondary)]"
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => handleSetLanguage("en")}
                className={`rounded-md px-2 py-1 text-xs font-bold ${
                  language === "en"
                    ? "bg-[#2563EB] text-white"
                    : "text-[var(--neutral-text-secondary)]"
                }`}
              >
                English
              </button>
            </div>
          }
        />
        <MenuItem
          Icon={CloudIcon}
          label={t("helpSupport")}
          onClick={() => {
            if (settings?.telegramUrl) {
              window.open(settings.telegramUrl, "_blank");
            } else {
              toast({ title: t("error"), description: "No support link available", variant: "destructive" });
            }
          }}
          accent="#0B0D55"
        />
        <MenuItem
          Icon={LogoutIcon}
          label={t("signOut")}
          onClick={() => setLogoutOpen(true)}
          accent="#DC2626"
          isDanger
        />
      </div>

      {/* App version footer */}
      <p className="mt-6 text-center text-[10px] text-[var(--neutral-text-secondary)]">
        TOPE TOUR v1.0 · {user?.ttid}
      </p>

      {/* Redeem dialog */}
      <RedeemDialog
        open={redeemOpen}
        onOpenChange={setRedeemOpen}
        onSubmit={handleRedeem}
      />

      {/* Themes dialog */}
      <ThemesDialog
        open={themesOpen}
        onOpenChange={setThemesOpen}
        currentTheme={theme}
        proStatus={user?.proStatus || "free"}
        onApply={handleApplyTheme}
      />

      {/* Mail dialog */}
      <MailDialog open={mailOpen} onOpenChange={setMailOpen} />

      {/* Referral dialog */}
      <ReferralDialog open={referralOpen} onOpenChange={setReferralOpen} />

      {/* Upgrade dialog (subscription) */}
      <UpgradeDialog
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        plan={upgradePlan}
        onSuccess={() => {
          // Refresh user via /api/auth/me
          api.get("/api/auth/me").then((res: any) => {
            if (res?.user) patchUser(res.user);
          });
        }}
      />

      {/* Logout confirm */}
      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent className="glass-strong max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-center text-lg font-black" style={{ color: "var(--neutral-text)" }}>
              {t("signOut")}
            </DialogTitle>
            <DialogDescription className="text-center text-sm">
              Are you sure you want to log out?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <Button
              variant="outline"
              className="flex-1 rounded-xl"
              onClick={() => setLogoutOpen(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              className="flex-1 rounded-xl bg-red-600 text-white hover:bg-red-700"
              onClick={handleLogout}
            >
              {t("signOut")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------- Sub-components ---------- */

function StatBox({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-xl bg-[var(--neutral-bg-tertiary)] p-3 text-center">
      <div className="text-[9px] uppercase tracking-wider text-[var(--neutral-text-secondary)]">
        {label}
      </div>
      <div
        className="mt-0.5 truncate text-sm font-black"
        style={{ color: accent || "var(--neutral-text)" }}
      >
        {value}
      </div>
    </div>
  );
}

function MenuItem({
  Icon,
  label,
  onClick,
  rightElement,
  rightLabel,
  accent,
  isDanger,
}: {
  Icon: React.ComponentType<{ size?: number }>;
  label: string;
  onClick?: () => void;
  rightElement?: React.ReactNode;
  rightLabel?: string;
  accent?: string;
  isDanger?: boolean;
}) {
  // When rightElement contains interactive elements (Switch, buttons),
  // render a <div> to avoid invalid nested <button> HTML.
  const isInteractive = !!rightElement;
  const className =
    "glass-neutral flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition hover:shadow-md";

  const inner = (
    <>
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
        style={{
          background: isDanger ? "#DC2626" : accent || "#2563EB",
        }}
      >
        <Icon size={16} />
      </div>
      <span
        className={`flex-1 text-sm font-semibold ${isDanger ? "text-red-600 dark:text-red-400" : "text-[var(--neutral-text)]"}`}
      >
        {label}
      </span>
      {rightLabel && (
        <span className="text-xs font-bold uppercase text-[var(--neutral-text-secondary)]">
          {rightLabel}
        </span>
      )}
      {rightElement}
      {!rightElement && (
        <ArrowRightIcon
          size={14}
          className="text-[var(--neutral-text-tertiary)]"
        />
      )}
    </>
  );

  if (isInteractive) {
    return <div className={className}>{inner}</div>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={className}
    >
      {inner}
    </button>
  );
}

function UpgradeCard({
  plan,
  price,
  showUSD,
  onUpgrade,
  t,
}: {
  plan: "pro" | "max";
  price: number;
  showUSD: boolean;
  onUpgrade: () => void;
  t: (k: string) => string;
}) {
  const isMax = plan === "max";
  return (
    <div
      className="glass hover-lift relative overflow-hidden rounded-2xl p-4"
      style={{
        borderTop: `3px solid ${isMax ? "#FFB6D9" : "#7D0D0D"}`,
      }}
    >
      {isMax && (
        <div className="absolute right-2 top-2">
          <CrownIcon size={14} className="text-amber-500" />
        </div>
      )}
      <div
        className={`text-xs font-black uppercase ${
          isMax ? "text-amber-500" : "text-[#7D0D0D]"
        }`}
      >
        {plan === "max" ? t("max") : t("pro")}
      </div>
      <div className="mt-1 text-2xl font-black text-[var(--neutral-text)]">
        {fmtAmount(price, showUSD)}
      </div>
      <div className="text-[10px] text-[var(--neutral-text-secondary)]">/{t("month")}</div>
      <button
        type="button"
        onClick={onUpgrade}
        className="btn-glow mt-3 w-full rounded-xl py-2 text-xs font-bold uppercase text-white"
        style={{ background: isMax ? "#FF6FB5" : "#2563EB" }}
      >
        {t("upgrade")}
      </button>
    </div>
  );
}

function RedeemDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (code: string) => Promise<{ success: boolean; reward?: number }>;
}) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-w-sm rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-center text-lg font-black" style={{ color: "var(--neutral-text)" }}>
            <TicketIcon size={18} />
            {t("redeemCode")}
          </DialogTitle>
        </DialogHeader>
        <RedeemForm onSubmit={onSubmit} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function RedeemForm({
  onSubmit,
  onDone,
}: {
  onSubmit: (code: string) => Promise<{ success: boolean; reward?: number }>;
  onDone: () => void;
}) {
  const t = useT();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<{ code: string; reward: number } | null>(null);

  const handleApply = async () => {
    if (!code.trim() || loading) return;
    setLoading(true);
    const result = await onSubmit(code.trim());
    if (result.success && typeof result.reward === "number") {
      setSuccess({ code: code.trim(), reward: result.reward });
    }
    setLoading(false);
  };

  if (success) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#2563EB]/10 to-[#2563EB]/5 p-4 text-center">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#2563EB] text-white">
            <CheckIcon size={20} />
          </div>
          <div className="text-sm font-bold text-[var(--neutral-text)]">
            {t("success")}
          </div>
          <div className="mt-1 text-xs text-[var(--neutral-text-secondary)]">
            {t("codeApplied")}{success.reward}
          </div>
        </div>

        <CopyField
          label={t("redeemCode")}
          value={success.code}
          mono
        />

        <Button
          className="btn-glow w-full rounded-xl text-white"
          style={{ background: "#2563EB" }}
          onClick={onDone}
        >
          {t("done")}
        </Button>
      </div>
    );
  }

  return (
    <>
      <div>
        <label className="mb-1 block text-xs font-semibold uppercase text-[var(--neutral-text-secondary)]">
          {t("enterCode")}
        </label>
        <Input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="WELCOME2024"
          className="h-12 rounded-xl font-mono text-base"
          autoFocus
        />
      </div>
      <DialogFooter>
        <Button
          className="btn-glow w-full rounded-xl text-white"
          style={{ background: "#2563EB" }}
          onClick={handleApply}
          disabled={!code.trim() || loading}
        >
          {loading ? (
            <>
              <RefreshIcon size={14} className="animate-spin" />
              {t("loading")}
            </>
          ) : (
            t("apply")
          )}
        </Button>
      </DialogFooter>
    </>
  );
}

function ThemesDialog({
  open,
  onOpenChange,
  currentTheme,
  proStatus,
  onApply,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  currentTheme: ThemeId;
  proStatus: ProStatus;
  onApply: (id: ThemeId) => void;
}) {
  const t = useT();
  const language = useAppStore((s) => s.language);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-h-[90vh] overflow-y-auto rounded-3xl tt-scroll">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-center text-lg font-black" style={{ color: "var(--neutral-text)" }}>
            <PaletteIcon size={18} />
            {t("themes")}
          </DialogTitle>
          <DialogDescription className="text-center text-xs">
            6 themes available · Free & Premium
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          {THEMES.map((theme) => {
            const unlocked = canUseTheme(theme, proStatus);
            const isSelected = currentTheme === theme.id;
            const themeName = language === "bn" ? theme.nameBn : theme.name;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => unlocked && onApply(theme.id)}
                disabled={!unlocked}
                className={`relative overflow-hidden rounded-2xl border-2 p-3 text-left transition-all ${
                  isSelected
                    ? "border-[#2563EB]"
                    : "border-transparent"
                } ${unlocked ? "hover-lift" : "opacity-60"}`}
                style={{
                  background: `linear-gradient(135deg, ${theme.colors.primary}22, ${theme.colors.accent}22)`,
                }}
              >
                {/* Color swatches */}
                <div className="mb-2 flex gap-1">
                  <div
                    className="h-8 w-8 rounded-lg"
                    style={{ background: theme.colors.primary }}
                  />
                  <div
                    className="h-8 w-8 rounded-lg"
                    style={{ background: theme.colors.secondary }}
                  />
                  <div
                    className="h-8 w-8 rounded-lg"
                    style={{ background: theme.colors.accent }}
                  />
                </div>
                <div className="text-xs font-bold text-[var(--neutral-text)]">
                  {themeName}
                </div>
                <div className="mt-0.5 text-[9px] uppercase text-[var(--neutral-text-secondary)]">
                  {theme.type === "default"
                    ? "Default"
                    : theme.type === "free"
                      ? "Free"
                      : theme.requires === "max"
                        ? "Max"
                        : "Pro"}
                  {theme.darkModeOnly && " · Dark"}
                </div>

                {/* Status indicator */}
                {isSelected && (
                  <div className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#2563EB] text-white">
                    <CheckIcon size={11} />
                  </div>
                )}
                {!unlocked && (
                  <div className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-black/30 text-white">
                    <LockIcon size={11} />
                  </div>
                )}
                {!unlocked && (
                  <div className="mt-1 text-[9px] font-bold uppercase text-[#2563EB]">
                    {t("upgradeToUnlock")}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl bg-black/5 p-3 text-[10px] text-[var(--neutral-text-secondary)]">
          Dark mode toggle is available for default theme only. Other themes have built-in dark/light variants.
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MailDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-h-[90vh] overflow-y-auto rounded-3xl tt-scroll">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-center text-lg font-black" style={{ color: "var(--neutral-text)" }}>
            <MailIcon size={18} />
            {t("mail")}
          </DialogTitle>
        </DialogHeader>
        <MailList />
      </DialogContent>
    </Dialog>
  );
}

function MailList() {
  const t = useT();
  const language = useAppStore((s) => s.language);
  const [mails, setMails] = useState<Mail[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    api
      .get("/api/mail")
      .then((res: any) => {
        if (mounted) setMails(res?.mails || []);
      })
      .catch(() => {
        if (mounted) setMails([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-2">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (mails.length === 0) {
    return (
      <div className="flex h-24 items-center justify-center text-sm text-[var(--neutral-text-secondary)]">
        {t("noMail")}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {mails.map((m) => {
        const expanded = expandedId === m.id;
        return (
          <div
            key={m.id}
            className="glass rounded-2xl border-l-4 p-3"
            style={{ borderLeftColor: m.read ? "var(--neutral-text-secondary)" : "#2563EB" }}
          >
            <button
              type="button"
              onClick={() => {
                setExpandedId(expanded ? null : m.id);
                if (!m.read) {
                  api.post(`/api/mail/${m.id}/read`).catch(() => {});
                }
              }}
              className="w-full text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-bold ${m.read ? "" : "text-[var(--neutral-text)]"}`}>
                  {m.title}
                </span>
                {!m.read && (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#2563EB]" />
                )}
              </div>
              <div className="mt-0.5 text-[10px] text-[var(--neutral-text-secondary)]">
                {m.sender ? `${t("from")}: ${m.sender.name}` : "System"} ·{" "}
                {fmtDateTime(m.createdAt, language)}
              </div>
            </button>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-2 border-t border-black/10 pt-2 text-xs text-[var(--neutral-text)]"
              >
                {m.body}
              </motion.div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function UpgradeDialog({
  open,
  onOpenChange,
  plan,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  plan: "pro" | "max";
  onSuccess: () => void;
}) {
  const t = useT();
  const price = plan === "max" ? 1000 : 500;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-h-[90vh] overflow-y-auto rounded-3xl tt-scroll">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-center text-lg font-black" style={{ color: "var(--neutral-text)" }}>
            <CrownIcon size={18} />
            {plan === "max" ? t("upgradeToMax") : t("upgradeToPro")}
          </DialogTitle>
          <DialogDescription className="text-center text-sm">
            ৳{price} / {t("month")} · 30 days
          </DialogDescription>
        </DialogHeader>
        <UpgradeForm plan={plan} onSuccess={onSuccess} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function UpgradeForm({
  plan,
  onSuccess,
  onClose,
}: {
  plan: "pro" | "max";
  onSuccess: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [method, setMethod] = useState<"bKash" | "Nagad" | null>(null);
  const [txId, setTxId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);

  const price = plan === "max" ? 1000 : 500;

  useEffect(() => {
    api
      .get("/api/settings")
      .then((s: any) => setSettings(s))
      .catch(() => {});
  }, []);

  const handleSubmit = async () => {
    if (!method || !txId.trim()) return;
    setSubmitting(true);
    try {
      await api.post("/api/subscriptions", {
        plan,
        method,
        txId: txId.trim(),
      });
      toast({
        title: t("success"),
        description: `${plan.toUpperCase()} activated! Enjoy premium features.`,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      toast({
        title: t("error"),
        description: err?.message || "Failed",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const targetNumber =
    method === "bKash" ? settings?.bkashNumber : settings?.nagadNumber;

  return (
    <>
      {/* Stepper */}
      <div className="mb-4 flex items-center justify-center gap-1.5">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className="h-1.5 rounded-full transition-all"
            style={{
              width: s <= step ? 32 : 16,
              background: s <= step ? "#2563EB" : "rgba(128,128,128,0.2)",
            }}
          />
        ))}
      </div>

      {step === 1 && (
        <div className="grid grid-cols-2 gap-2">
          {(["bKash", "Nagad"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMethod(m);
                setStep(2);
              }}
              className="glass flex flex-col items-center gap-2 rounded-2xl border-2 border-transparent p-4"
            >
              <div
                className="flex h-12 w-12 items-center justify-center rounded-full text-white"
                style={{ background: m === "bKash" ? "#E2136E" : "#F5A623" }}
              >
                <span className="text-sm font-black">{m === "bKash" ? "bK" : "N"}</span>
              </div>
              <span className="text-xs font-bold uppercase">{m}</span>
            </button>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <p className="text-center text-sm font-medium text-[var(--neutral-text)]">
            Send ৳{price} via {method} to:
          </p>
          <div className="glass rounded-2xl p-4 text-center">
            <div className="text-xs uppercase text-[var(--neutral-text-secondary)]">
              {method} Number
            </div>
            <div className="my-2 text-xl font-mono font-bold text-[var(--neutral-text)]">
              {targetNumber || "—"}
            </div>
          </div>
          <p className="text-center text-[10px] text-[var(--neutral-text-secondary)]">
            Copy the Transaction ID from SMS for next step.
          </p>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <p className="text-center text-sm font-medium text-[var(--neutral-text)]">
            {t("depositFlow.step4")}
          </p>
          <Input
            type="text"
            value={txId}
            onChange={(e) => setTxId(e.target.value)}
            placeholder="9XKQ12345AB"
            className="h-12 rounded-xl font-mono text-base"
            autoFocus
          />
          <div className="glass rounded-xl p-3 text-xs text-[var(--neutral-text-secondary)]">
            Plan: <span className="font-bold text-[var(--neutral-text)]">{plan.toUpperCase()}</span>
            <span> · Amount: <span className="font-bold text-[var(--neutral-text)]">৳{price}</span></span>
          </div>
          <SlideToVerify onComplete={handleSubmit} disabled={submitting} />
          {submitting && (
            <p className="text-center text-xs text-[var(--neutral-text-secondary)]">
              <RefreshIcon size={12} className="mr-1 inline animate-spin" />
              {t("depositFlow.processing")}
            </p>
          )}
        </div>
      )}

      {step < 3 && step > 1 && (
        <div className="mt-4 flex gap-2">
          <Button
            variant="outline"
            className="flex-1 rounded-xl"
            onClick={() => setStep((s) => s - 1)}
          >
            {t("back")}
          </Button>
          <Button
            className="btn-glow flex-1 rounded-xl text-white"
            style={{ background: "#2563EB" }}
            onClick={() => setStep((s) => s + 1)}
          >
            {t("next")}
            <ArrowRightIcon size={14} />
          </Button>
        </div>
      )}
    </>
  );
}

/* ---------- Referral ---------- */

interface ReferredUser {
  id: string;
  name: string;
  username: string;
  ttid: string;
  joinedDate: string;
  rewardGiven: boolean;
}

interface ReferralData {
  referralCode: string;
  referredByCode: string | null;
  referralCount: number;
  referredUsers: ReferredUser[];
}

function ReferralDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-h-[90vh] max-w-md overflow-y-auto rounded-3xl tt-scroll">
        <DialogHeader>
          <DialogTitle
            className="flex items-center justify-center gap-2 text-center text-lg font-black"
            style={{ color: "var(--neutral-text)" }}
          >
            <GiftIcon size={18} />
            {t("referralCode")}
          </DialogTitle>
          <DialogDescription className="text-center text-xs">
            {t("referralCodeDesc")}
          </DialogDescription>
        </DialogHeader>
        <ReferralContent />
      </DialogContent>
    </Dialog>
  );
}

function ReferralContent() {
  const t = useT();
  const language = useAppStore((s) => s.language);
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);

  // Mount-only fetch — this component remounts each time the Dialog opens
  // because DialogPortal only renders its content while `open` is true.
  useEffect(() => {
    let mounted = true;
    api
      .get("/api/referrals")
      .then((res: any) => {
        if (mounted) setData(res as ReferralData);
      })
      .catch(() => {
        if (mounted) setData(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-24 items-center justify-center text-sm text-[var(--neutral-text-secondary)]">
        {t("noData")}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Referral code (large, copyable via CopyField) */}
      <div className="rounded-2xl bg-gradient-to-br from-[#2563EB]/10 to-[#2563EB]/5 p-4 text-center">
        <div className="text-[10px] uppercase tracking-wider text-[var(--neutral-text-secondary)]">
          {t("referralCode")}
        </div>
        <div
          className="mt-1 break-all font-mono text-3xl font-black text-[#2563EB]"
          aria-live="polite"
        >
          {data.referralCode}
        </div>
      </div>

      {/* Copyable referral code field */}
      <CopyField
        label={t("referralCode")}
        value={data.referralCode}
        mono
      />

      {/* Referral count */}
      <div className="glass rounded-2xl p-4 text-center">
        <div className="text-3xl font-black text-[var(--neutral-text)]">
          {data.referralCount}
        </div>
        <div className="text-xs text-[var(--neutral-text-secondary)]">
          {t("referralCount")}
        </div>
        {data.referredByCode && (
          <div className="mt-2 text-[10px] text-[var(--neutral-text-secondary)]">
            {t("referralBadge")}: {data.referredByCode}
          </div>
        )}
      </div>

      {/* Referred users list */}
      <div>
        <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
          {t("referredUsers")}
        </h4>
        {data.referredUsers.length === 0 ? (
          <div className="glass flex h-20 items-center justify-center rounded-2xl text-center text-xs text-[var(--neutral-text-secondary)]">
            {t("noReferrals")}
          </div>
        ) : (
          <div className="tt-scroll max-h-60 space-y-2 overflow-y-auto">
            {data.referredUsers.map((u) => (
              <div
                key={u.id}
                className="glass flex items-center gap-3 rounded-xl p-3"
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ background: "#2563EB" }}
                >
                  {getInitials(u.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-[var(--neutral-text)]">
                    {u.name}
                  </div>
                  <div className="truncate text-[11px] text-[var(--neutral-text-secondary)]">
                    @{u.username} · {fmtDate(u.joinedDate, language)}
                  </div>
                </div>
                <div className="w-28 shrink-0">
                  <CopyField
                    label={t("username")}
                    value={u.username}
                    mono
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Note */}
      <div className="rounded-xl bg-black/5 p-3 text-[10px] text-[var(--neutral-text-secondary)]">
        {t("referralCodeDesc")}
      </div>
    </div>
  );
}
