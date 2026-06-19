"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore, useT } from "@/lib/store";
import { api } from "@/lib/api";
import { MegaphoneIcon, XIcon } from "@/components/icons";
import BottomNav from "./BottomNav";
import HomeScreen from "./HomeScreen";
import WalletScreen from "./WalletScreen";
import LeaderboardScreen from "./LeaderboardScreen";
import HistoryScreen from "./HistoryScreen";
import ProfileScreen from "./ProfileScreen";
import ThemeApplyOverlay from "./ThemeApplyOverlay";

export default function PlayerApp() {
  const t = useT();
  const playerTab = useAppStore((s) => s.playerTab);
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [showAnnouncement, setShowAnnouncement] = useState(true);

  // Fetch announcement from settings
  useEffect(() => {
    let mounted = true;
    api
      .get("/api/settings")
      .then((s: any) => {
        if (mounted && s?.announcementActive && s?.announcement) {
          setAnnouncement(s.announcement);
        } else if (mounted) {
          setAnnouncement(null);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="relative mx-auto min-h-screen w-full max-w-md bg-[var(--theme-bg)]">
      {/* Announcement ticker */}
      <AnimatePresence>
        {announcement && showAnnouncement && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="sticky top-0 z-30"
          >
            <div
              className="flex items-center gap-2 px-3 py-2 text-white"
              style={{ background: "#0B0D55" }}
            >
              <MegaphoneIcon size={14} className="shrink-0" />
              <div className="flex-1 overflow-hidden">
                <motion.div
                  initial={{ x: "100%" }}
                  animate={{ x: "-100%" }}
                  transition={{
                    duration: 15,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="whitespace-nowrap text-xs font-semibold"
                >
                  {announcement}
                </motion.div>
              </div>
              <button
                type="button"
                onClick={() => setShowAnnouncement(false)}
                className="shrink-0 rounded-full p-1 transition-colors hover:bg-white/20"
                aria-label="Dismiss announcement"
              >
                <XIcon size={12} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tab content with page-slide animation */}
      <main className="min-h-[calc(100vh-64px)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={playerTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25 }}
            className="animate-page-slide"
          >
            {renderTab(playerTab, t)}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom navigation */}
      <BottomNav />

      {/* Theme apply overlay */}
      <ThemeApplyOverlay />
    </div>
  );
}

function renderTab(tab: string, t: (k: string) => string) {
  switch (tab) {
    case "home":
      return <HomeScreen />;
    case "wallet":
      return <WalletScreen />;
    case "leaderboard":
      return <LeaderboardScreen />;
    case "history":
      return <HistoryScreen />;
    case "profile":
      return <ProfileScreen />;
    default:
      return (
        <div className="flex h-64 items-center justify-center text-sm text-[var(--theme-subtext)]">
          {t("noData")}
        </div>
      );
  }
}
