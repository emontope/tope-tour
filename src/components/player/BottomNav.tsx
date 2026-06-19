"use client";

import { useAppStore, useT } from "@/lib/store";
import {
  GamepadIcon,
  WalletCardIcon,
  TrophyIcon,
  ClipboardHistoryIcon,
  PersonIcon,
} from "@/components/icons";

interface NavItem {
  id: string;
  label: string;
  Icon: React.ComponentType<{ size?: number }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "home", Icon: GamepadIcon },
  { id: "wallet", label: "wallet", Icon: WalletCardIcon },
  { id: "leaderboard", label: "leaderboard", Icon: TrophyIcon },
  { id: "history", label: "history", Icon: ClipboardHistoryIcon },
  { id: "profile", label: "profile", Icon: PersonIcon },
];

export default function BottomNav() {
  const t = useT();
  const playerTab = useAppStore((s) => s.playerTab);
  const setPlayerTab = useAppStore((s) => s.setPlayerTab);

  return (
    <nav
      aria-label="Primary"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md"
    >
      <div className="glass-neutral-strong mx-3 mb-3 flex items-end justify-around rounded-3xl px-2 py-2 shadow-2xl">
        {NAV_ITEMS.map((item, idx) => {
          const active = playerTab === item.id;
          const isCenter = idx === 2;
          const Icon = item.Icon;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setPlayerTab(item.id)}
              aria-label={t(item.label)}
              aria-current={active ? "page" : undefined}
              className={`tt-nav-item ${active ? "tt-nav-active" : ""} ${
                isCenter ? "-translate-y-3 !flex-none" : ""
              }`}
              style={isCenter ? { width: 56 } : undefined}
            >
              {/* Elevated circular background for center (leaderboard) */}
              {isCenter && (
                <div
                  className="absolute -top-1 flex h-12 w-12 items-center justify-center rounded-full shadow-lg ring-4 ring-[var(--theme-bg)]"
                  style={{
                    background: active
                      ? "var(--theme-primary)"
                      : "var(--theme-surface)",
                    color: active ? "#FFFFFF" : "var(--theme-subtext)",
                    border: "2px solid var(--theme-primary)",
                  }}
                >
                  <Icon size={22} />
                </div>
              )}

              {/* Normal icon for non-center items */}
              {!isCenter && (
                <div className="tt-nav-icon flex h-7 w-7 items-center justify-center">
                  <Icon size={22} />
                </div>
              )}

              {/* Label */}
              <span className={`tt-nav-label ${isCenter ? "mt-5" : ""}`}>
                {t(item.label)}
              </span>

              {/* Gradient underline for active non-center tabs */}
              {active && !isCenter && (
                <span className="tt-nav-underline" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
