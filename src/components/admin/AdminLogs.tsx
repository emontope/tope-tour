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
import { fmtDateTime, NAVY, AMBER, RED, GREEN, BLUE } from "./_helpers";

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

function actionColor(action: string): string {
  if (action.includes("ban")) return RED;
  if (action.includes("cancel") || action.includes("reject") || action.includes("delete") || action.includes("kick")) return RED;
  if (action.includes("approve") || action.includes("success")) return GREEN;
  if (action.includes("create") || action.includes("issue")) return BLUE;
  if (action.includes("update")) return AMBER;
  return NAVY;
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
        <h2 className="text-xl font-bold md:text-2xl" style={{ color: NAVY }}>
          {t("activityLog")}
        </h2>
        <p className="text-xs text-[var(--theme-subtext)] md:text-sm">
          {logs.length} {t("recentActivity")}
        </p>
      </div>

      {/* Filter */}
      <div className="glass flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <Label className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-subtext)]">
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
              className="inline-flex items-center gap-1 rounded-full bg-black/5 px-2 py-0.5 font-semibold dark:bg-white/10"
            >
              <span className="capitalize text-[var(--theme-subtext)]">{k}</span>
              <b style={{ color: NAVY }}>{v}</b>
            </span>
          ))}
        </div>
      </div>

      {/* Logs list */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <EmptyState Icon={ActivityIcon} message={t("noData")} />
      ) : (
        <ul className="tt-scroll max-h-[calc(100vh-280px)] space-y-2 overflow-y-auto pr-1">
          {logs.map((log) => {
            const color = actionColor(log.action);
            return (
              <li
                key={log.id}
                className="glass hover-lift flex items-start gap-3 p-3"
                style={{ borderLeft: `4px solid ${color}` }}
              >
                <div
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ background: color }}
                >
                  <ActivityIcon size={14} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold" style={{ color: NAVY }}>
                      {log.adminName}
                    </p>
                    <span
                      className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                      style={{ background: color }}
                    >
                      {log.action}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--theme-subtext)]">
                    {log.details || "—"}
                  </p>
                  {log.targetType && (
                    <p className="mt-0.5 text-[10px] text-[var(--theme-subtext)]">
                      <span className="font-mono">{log.targetType}</span>
                      {log.targetId ? ` · ${log.targetId.slice(0, 12)}…` : ""}
                    </p>
                  )}
                </div>
                <time className="shrink-0 text-[10px] text-[var(--theme-subtext)]">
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
    <div className="glass flex flex-col items-center justify-center gap-3 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/5 text-[var(--theme-subtext)] dark:bg-white/10">
        <Icon size={28} />
      </div>
      <p className="text-sm text-[var(--theme-subtext)]">{message}</p>
    </div>
  );
}
