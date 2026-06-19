"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  UsersIcon,
  GamepadIcon,
  ChartIcon,
  CrownIcon,
  ActivityIcon,
  ArrowRightIcon,
  PlusIcon,
  CheckIcon,
} from "@/components/icons";
import type { AppStats, AdminLog } from "@/lib/types";
import { fmtDateTime, NAVY, GREEN, AMBER, RED, BLUE } from "./_helpers";

interface StatCardProps {
  label: string;
  value: string;
  Icon: (props: any) => ReactNode;
  tint: string;
  delay: number;
}

function StatCard({ label, value, Icon, tint, delay }: StatCardProps) {
  return (
    <div
      className="glass animate-stat-pop hover-lift relative overflow-hidden p-4 md:p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-15"
        style={{ background: tint }}
        aria-hidden
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-subtext)] md:text-xs">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold md:text-3xl" style={{ color: tint }}>
            {value}
          </p>
        </div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-md"
          style={{ background: tint }}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const t = useT();
  const setAdminTab = useAppStore((s) => s.setAdminTab);
  const [stats, setStats] = useState<AppStats | null>(null);
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, logsRes] = await Promise.all([
        api.get("/api/admin/stats").catch(() => null),
        api.get("/api/admin/logs?limit=5").catch(() => null),
      ]);
      if (statsRes) setStats(statsRes as AppStats);
      if (logsRes?.logs) setLogs(logsRes.logs as AdminLog[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold md:text-2xl" style={{ color: NAVY }}>
          {t("dashboard")}
        </h2>
        <p className="text-xs text-[var(--theme-subtext)] md:text-sm">
          {t("recentActivity")} · {new Date().toLocaleDateString()}
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-5">
        {loading || !stats ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))
        ) : (
          <>
            <StatCard
              label={t("totalUsers")}
              value={String(stats.totalUsers)}
              Icon={UsersIcon}
              tint={NAVY}
              delay={0}
            />
            <StatCard
              label={t("activeTournaments")}
              value={String(stats.activeTournaments)}
              Icon={GamepadIcon}
              tint={BLUE}
              delay={80}
            />
            <StatCard
              label={t("pendingDeposits")}
              value={String(stats.pendingDeposits)}
              Icon={ChartIcon}
              tint={AMBER}
              delay={160}
            />
            <StatCard
              label={t("pendingWithdrawals")}
              value={String(stats.pendingWithdrawals)}
              Icon={ChartIcon}
              tint={RED}
              delay={240}
            />
            <StatCard
              label={t("totalRevenue")}
              value={formatTaka(stats.totalRevenue)}
              Icon={CrownIcon}
              tint={GREEN}
              delay={320}
            />
          </>
        )}
      </div>

      {/* Quick actions */}
      <div className="glass p-4 md:p-5">
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--theme-subtext)]">
          {t("quickActions")}
        </h3>
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={() => setAdminTab("tournaments")}
            className="btn-glow gap-2 text-white"
            style={{ background: NAVY }}
          >
            <PlusIcon size={16} />
            {t("createTournament")}
          </Button>
          <Button
            onClick={() => setAdminTab("transactions")}
            className="btn-glow gap-2 text-white"
            style={{ background: GREEN }}
          >
            <CheckIcon size={16} />
            {t("approveTxn")}
          </Button>
        </div>
      </div>

      {/* Recent activity */}
      <div className="glass p-4 md:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--theme-subtext)]">
            {t("recentActivity")}
          </h3>
          <button
            type="button"
            onClick={() => setAdminTab("logs")}
            className="flex items-center gap-1 text-xs font-semibold text-[var(--theme-primary)] hover:underline"
          >
            {t("activityLog")}
            <ArrowRightIcon size={14} />
          </button>
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <ActivityIcon size={32} className="text-[var(--theme-subtext)]" />
            <p className="text-sm text-[var(--theme-subtext)]">{t("noData")}</p>
          </div>
        ) : (
          <ul className="tt-scroll max-h-96 space-y-2 overflow-y-auto pr-1">
            {logs.map((log) => (
              <li
                key={log.id}
                className="flex items-start gap-3 rounded-xl border border-black/5 bg-white/40 p-3 dark:border-white/10 dark:bg-white/5"
              >
                <div
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ background: NAVY }}
                >
                  <ActivityIcon size={14} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{log.adminName}</p>
                  <p className="truncate text-xs text-[var(--theme-subtext)]">
                    <span className="font-medium text-[var(--theme-text)]">
                      {log.action}
                    </span>
                    {log.details ? ` · ${log.details}` : ""}
                  </p>
                </div>
                <time className="shrink-0 text-[10px] text-[var(--theme-subtext)]">
                  {fmtDateTime(log.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// keep imports referenced (lint cleanliness)
void BLUE;
void RED;
void AMBER;
