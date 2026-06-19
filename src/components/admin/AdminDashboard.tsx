"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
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
import { fmtDateTime } from "./_helpers";

interface StatCardProps {
  label: string;
  value: string;
  Icon: (props: any) => ReactNode;
  /** Tailwind text/bg color class, e.g. "blue" | "amber" | "red" | "green" | "indigo" */
  tone: "blue" | "amber" | "red" | "green" | "indigo";
  delay: number;
}

const TONES: Record<StatCardProps["tone"], { text: string; bg: string; ring: string }> = {
  blue: { text: "text-blue-600 dark:text-blue-400", bg: "bg-blue-600", ring: "bg-blue-100 dark:bg-blue-900/30" },
  amber: { text: "text-amber-600 dark:text-amber-400", bg: "bg-amber-500", ring: "bg-amber-100 dark:bg-amber-900/30" },
  red: { text: "text-red-600 dark:text-red-400", bg: "bg-red-600", ring: "bg-red-100 dark:bg-red-900/30" },
  green: { text: "text-green-600 dark:text-green-400", bg: "bg-green-600", ring: "bg-green-100 dark:bg-green-900/30" },
  indigo: { text: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-600", ring: "bg-indigo-100 dark:bg-indigo-900/30" },
};

function StatCard({ label, value, Icon, tone, delay }: StatCardProps) {
  const t = TONES[tone];
  return (
    <div
      className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm transition hover:shadow-md"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-30 ${t.ring}`} aria-hidden />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 md:text-xs">
            {label}
          </p>
          <p className={`mt-2 text-2xl font-bold md:text-3xl ${t.text}`}>{value}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm ${t.bg}`}>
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
        <h2 className="text-xl font-bold md:text-2xl text-gray-900 dark:text-gray-100">
          {t("dashboard")}
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
          {t("recentActivity")} · {new Date().toLocaleDateString()}
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-5">
        {loading || !stats ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))
        ) : (
          <>
            <StatCard
              label={t("totalUsers")}
              value={String(stats.totalUsers)}
              Icon={UsersIcon}
              tone="indigo"
              delay={0}
            />
            <StatCard
              label={t("activeTournaments")}
              value={String(stats.activeTournaments)}
              Icon={GamepadIcon}
              tone="blue"
              delay={80}
            />
            <StatCard
              label={t("pendingDeposits")}
              value={String(stats.pendingDeposits)}
              Icon={ChartIcon}
              tone="amber"
              delay={160}
            />
            <StatCard
              label={t("pendingWithdrawals")}
              value={String(stats.pendingWithdrawals)}
              Icon={ChartIcon}
              tone="red"
              delay={240}
            />
            <StatCard
              label={t("totalRevenue")}
              value={formatTaka(stats.totalRevenue)}
              Icon={CrownIcon}
              tone="green"
              delay={320}
            />
          </>
        )}
      </div>

      {/* Quick actions */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm md:p-5">
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {t("quickActions")}
        </h3>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setAdminTab("tournaments")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            <PlusIcon size={16} />
            {t("createTournament")}
          </button>
          <button
            type="button"
            onClick={() => setAdminTab("transactions")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
          >
            <CheckIcon size={16} />
            {t("approveTxn")}
          </button>
        </div>
      </div>

      {/* Recent activity */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm md:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            {t("recentActivity")}
          </h3>
          <button
            type="button"
            onClick={() => setAdminTab("logs")}
            className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            {t("activityLog")}
            <ArrowRightIcon size={14} />
          </button>
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <ActivityIcon size={32} className="text-gray-400" />
            <p className="text-sm text-gray-500 dark:text-gray-400">{t("noData")}</p>
          </div>
        ) : (
          <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {logs.map((log) => (
              <li
                key={log.id}
                className="flex items-start gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-3"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <ActivityIcon size={14} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{log.adminName}</p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {log.action}
                    </span>
                    {log.details ? ` · ${log.details}` : ""}
                  </p>
                </div>
                <time className="shrink-0 text-[10px] text-gray-500 dark:text-gray-400">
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
