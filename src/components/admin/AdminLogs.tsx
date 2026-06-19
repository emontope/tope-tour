"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { ActivityIcon } from "@/components/icons";
import type { AdminLog } from "@/lib/types";
import { fmtDateTime } from "./_helpers";

const ACTION_FILTERS: { id: string; label: string }[] = [
  { id: "all", label: "all" },
  { id: "tournament_create", label: "Tournament Create" },
  { id: "tournament_update", label: "Tournament Update" },
  { id: "tournament_cancel", label: "Tournament Cancel" },
  { id: "tournament_reveal_room", label: "Tournament Reveal" },
  { id: "tournament_kick_player", label: "Tournament Kick" },
  { id: "transaction_approve", label: "Txn Approve" },
  { id: "transaction_reject", label: "Txn Reject" },
  { id: "user_update", label: "User Update" },
  { id: "user_ban", label: "User Ban" },
  { id: "user_unban", label: "User Unban" },
  { id: "user_balance_adjust", label: "Balance Adjust" },
  { id: "mail_send", label: "Mail Send" },
  { id: "subscription_issue", label: "Subscription Issue" },
  { id: "redeem_code_create", label: "Redeem Create" },
  { id: "promo_code_create", label: "Promo Create" },
  { id: "banner_create", label: "Banner Create" },
];

// Tailwind classes for action pill + accent + icon bg
function actionClasses(action: string): { pill: string; icon: string; accent: string } {
  if (
    action.includes("ban") ||
    action.includes("cancel") ||
    action.includes("reject") ||
    action.includes("delete") ||
    action.includes("kick")
  ) {
    return {
      pill: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
      icon: "bg-red-600 text-white",
      accent: "border-l-red-500",
    };
  }
  if (action.includes("approve") || action.includes("success") || action.includes("unban")) {
    return {
      pill: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
      icon: "bg-green-600 text-white",
      accent: "border-l-green-500",
    };
  }
  if (action.includes("create") || action.includes("issue")) {
    return {
      pill: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
      icon: "bg-blue-600 text-white",
      accent: "border-l-blue-500",
    };
  }
  if (action.includes("update") || action.includes("adjust")) {
    return {
      pill: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
      icon: "bg-amber-500 text-white",
      accent: "border-l-amber-500",
    };
  }
  return {
    pill: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
    icon: "bg-gray-600 text-white",
    accent: "border-l-gray-500",
  };
}

export default function AdminLogs() {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState<string>("all");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const url = actionFilter === "all" ? "/api/admin/logs?limit=100" : `/api/admin/logs?limit=100&action=${actionFilter}`;
      const res: any = await api.get(url);
      setLogs(res?.logs || []);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    const id = setTimeout(fetchLogs, 150);
    return () => clearTimeout(id);
  }, [fetchLogs]);

  const stats = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const l of logs) {
      const key = l.action.split("_")[0];
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [logs]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold md:text-2xl text-gray-900 dark:text-gray-100">
          {t("activityLog")}
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
          {logs.length} {t("recentActivity")}
        </p>
      </div>

      {/* Filter */}
      <div className="flex flex-col gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 shadow-sm md:flex-row md:items-center">
        <Label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {t("filter")}
        </Label>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-full md:w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTION_FILTERS.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.id === "all" ? t("all") : f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="ml-auto flex flex-wrap gap-2 text-[10px]">
          {Object.entries(stats).map(([k, v]) => (
            <span
              key={k}
              className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 font-semibold"
            >
              <span className="capitalize text-gray-500 dark:text-gray-400">{k}</span>
              <b className="text-gray-900 dark:text-gray-100">{v}</b>
            </span>
          ))}
        </div>
      </div>

      {/* Logs list */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <EmptyState Icon={ActivityIcon} message={t("noData")} />
      ) : (
        <ul className="max-h-[calc(100vh-280px)] space-y-2 overflow-y-auto pr-1">
          {logs.map((log) => {
            const cls = actionClasses(log.action);
            return (
              <li
                key={log.id}
                className={`flex items-start gap-3 rounded-lg border border-gray-200 dark:border-gray-800 border-l-4 bg-white dark:bg-gray-900 p-3 shadow-sm ${cls.accent}`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cls.icon}`}
                >
                  <ActivityIcon size={14} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                      {log.adminName}
                    </p>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${cls.pill}`}
                    >
                      {log.action}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {log.details || "—"}
                  </p>
                  {log.targetType && (
                    <p className="mt-0.5 text-[10px] text-gray-500 dark:text-gray-400">
                      <span className="font-mono">{log.targetType}</span>
                      {log.targetId ? ` · ${log.targetId.slice(0, 12)}…` : ""}
                    </p>
                  )}
                </div>
                <time className="shrink-0 text-[10px] text-gray-500 dark:text-gray-400">
                  {fmtDateTime(log.createdAt, lang)}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function EmptyState({
  Icon,
  message,
}: {
  Icon: (props: any) => ReactNode;
  message: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 py-12 text-center shadow-sm">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 text-gray-400 dark:bg-gray-800">
        <Icon size={28} />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
    </div>
  );
}
