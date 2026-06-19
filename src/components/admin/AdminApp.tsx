"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore, useT } from "@/lib/store";
import { api } from "@/lib/api";
import {
  SettingsIcon,
  BellIcon,
  LogoutIcon,
  ChartIcon,
  GamepadIcon,
  WalletCardIcon,
  UsersIcon,
  MailIcon,
  TicketIcon,
  TagIcon,
  MegaphoneIcon,
  CrownIcon,
  ActivityIcon,
} from "@/components/icons";
import AdminSidebar from "./AdminSidebar";
import AdminDashboard from "./AdminDashboard";
import AdminTournaments from "./AdminTournaments";
import AdminTransactions from "./AdminTransactions";
import AdminUsers from "./AdminUsers";
import AdminMail from "./AdminMail";
import AdminRedeemCodes from "./AdminRedeemCodes";
import AdminPromoCodes from "./AdminPromoCodes";
import AdminBanners from "./AdminBanners";
import AdminSubscriptions from "./AdminSubscriptions";
import AdminSettings from "./AdminSettings";
import AdminLogs from "./AdminLogs";

export default function AdminApp() {
  const t = useT();
  const adminTab = useAppStore((s) => s.adminTab);
  const setAdminTab = useAppStore((s) => s.setAdminTab);
  const user = useAppStore((s) => s.user);
  const logout = useAppStore((s) => s.logout);
  const patchUser = useAppStore((s) => s.patchUser);

  // Keep client user state fresh (role / balance / ban flag)
  useEffect(() => {
    let mounted = true;
    api
      .get("/api/auth/me")
      .then((u: any) => {
        if (mounted && u) patchUser(u);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [patchUser]);

  const handleLogout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {
      // ignore
    }
    logout();
  };

  const quickJump = (tab: string) => setAdminTab(tab);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--theme-bg)] text-[var(--theme-text)]">
      {/* Top header (glass) */}
      <header
        className="glass-strong sticky top-0 z-40 flex items-center justify-between gap-3 px-4 py-3 md:px-6"
        style={{ borderRadius: 0 }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
            style={{ background: "#0B0D55" }}
            aria-hidden
          >
            <CrownIcon size={18} />
          </div>
          <div className="leading-tight">
            <h1
              className="text-sm font-bold tracking-wider md:text-base"
              style={{ color: "#0B0D55" }}
            >
              TOPE TOUR ADMIN
            </h1>
            <p className="text-[10px] text-[var(--theme-subtext)] md:text-xs">
              {t("adminPanel")}
              {user ? ` · ${user.username}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => quickJump("settings")}
            className="hover-lift flex h-9 w-9 items-center justify-center rounded-lg text-[var(--theme-text)] transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            aria-label={t("settings")}
          >
            <SettingsIcon size={18} />
          </button>
          <button
            type="button"
            onClick={() => quickJump("logs")}
            className="hover-lift relative flex h-9 w-9 items-center justify-center rounded-lg text-[var(--theme-text)] transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            aria-label={t("activityLog")}
          >
            <BellIcon size={18} />
            <span
              className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full"
              style={{ background: "#DC2626" }}
            />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="hover-lift flex h-9 w-9 items-center justify-center rounded-lg text-[var(--theme-text)] transition-colors hover:bg-red-500/10 hover:text-red-500"
            aria-label={t("signOut")}
            title={t("signOut")}
          >
            <LogoutIcon size={18} />
          </button>
        </div>
      </header>

      {/* Mobile horizontal tabs */}
      <div className="md:hidden">
        <AdminSidebar orientation="horizontal" />
      </div>

      {/* Desktop layout: sidebar + main */}
      <div className="flex flex-1">
        <aside className="hidden md:block md:w-60 md:shrink-0">
          <AdminSidebar orientation="vertical" />
        </aside>

        <main className="min-w-0 flex-1 px-4 py-4 md:px-6 md:py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={adminTab}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
              className="animate-page-slide"
            >
              {renderSection(adminTab, quickJump)}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function renderSection(tab: string, _quickJump: (tab: string) => void) {
  switch (tab) {
    case "dashboard":
      return <AdminDashboard />;
    case "tournaments":
      return <AdminTournaments />;
    case "transactions":
      return <AdminTransactions />;
    case "users":
      return <AdminUsers />;
    case "mail":
      return <AdminMail />;
    case "redeem":
      return <AdminRedeemCodes />;
    case "promo":
      return <AdminPromoCodes />;
    case "banners":
      return <AdminBanners />;
    case "subscriptions":
      return <AdminSubscriptions />;
    case "settings":
      return <AdminSettings />;
    case "logs":
      return <AdminLogs />;
    default:
      return <AdminDashboard />;
  }
}

// Keep icons referenced for sidebar type safety in editor (tree-shaken otherwise)
void ChartIcon;
void GamepadIcon;
void WalletCardIcon;
void UsersIcon;
void MailIcon;
void TicketIcon;
void TagIcon;
void MegaphoneIcon;
void CrownIcon;
void ActivityIcon;
