"use client";

import { useAppStore, useT } from "@/lib/store";
import {
  ChartIcon,
  GamepadIcon,
  WalletCardIcon,
  UsersIcon,
  MailIcon,
  TicketIcon,
  TagIcon,
  MegaphoneIcon,
  CrownIcon,
  SettingsIcon,
  ActivityIcon,
} from "@/components/icons";
import type { ReactNode, SVGProps } from "react";

type IconType = (props: SVGProps<SVGSVGElement> & { size?: number }) => ReactNode;

interface NavItem {
  id: string;
  labelKey: string;
  Icon: IconType;
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", labelKey: "dashboard", Icon: ChartIcon },
  { id: "tournaments", labelKey: "tournaments", Icon: GamepadIcon },
  { id: "transactions", labelKey: "transactions", Icon: WalletCardIcon },
  { id: "users", labelKey: "users", Icon: UsersIcon },
  { id: "mail", labelKey: "mailSystem", Icon: MailIcon },
  { id: "redeem", labelKey: "redeemCodes", Icon: TicketIcon },
  { id: "promo", labelKey: "promoCodes", Icon: TagIcon },
  { id: "banners", labelKey: "banners", Icon: MegaphoneIcon },
  { id: "subscriptions", labelKey: "subscriptions", Icon: CrownIcon },
  { id: "settings", labelKey: "settings", Icon: SettingsIcon },
  { id: "logs", labelKey: "activityLog", Icon: ActivityIcon },
];

interface Props {
  orientation: "vertical" | "horizontal";
}

export default function AdminSidebar({ orientation }: Props) {
  const t = useT();
  const adminTab = useAppStore((s) => s.adminTab);
  const setAdminTab = useAppStore((s) => s.setAdminTab);

  if (orientation === "horizontal") {
    return (
      <nav
        aria-label="Admin sections"
        className="glass tt-scroll sticky top-[57px] z-30 flex gap-1 overflow-x-auto border-b border-white/10 px-2 py-2"
        style={{ borderRadius: 0 }}
      >
        {NAV_ITEMS.map((item) => {
          const active = adminTab === item.id;
          const { Icon } = item;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setAdminTab(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                active
                  ? "text-white shadow-md"
                  : "text-[var(--theme-subtext)] hover:bg-black/5 dark:hover:bg-white/10"
              }`}
              style={active ? { background: "#0B0D55" } : undefined}
            >
              <Icon size={14} />
              <span className="whitespace-nowrap">{t(item.labelKey)}</span>
            </button>
          );
        })}
      </nav>
    );
  }

  // Vertical desktop sidebar
  return (
    <nav
      aria-label="Admin sections"
      className="glass tt-scroll sticky top-[73px] z-30 m-4 ml-0 mr-3 flex max-h-[calc(100vh-89px)] flex-col gap-1 overflow-y-auto p-3"
    >
      <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-wider text-[var(--theme-subtext)]">
        {t("adminPanel")}
      </p>
      {NAV_ITEMS.map((item) => {
        const active = adminTab === item.id;
        const { Icon } = item;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setAdminTab(item.id)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
              active
                ? "text-white shadow-md"
                : "text-[var(--theme-text)] hover:bg-black/5 dark:hover:bg-white/10"
            }`}
            style={active ? { background: "#0B0D55" } : undefined}
          >
            <Icon size={16} />
            <span className="truncate">{t(item.labelKey)}</span>
          </button>
        );
      })}
    </nav>
  );
}
