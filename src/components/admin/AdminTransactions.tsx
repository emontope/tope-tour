"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  CheckIcon,
  XIcon,
  SearchIcon,
  WalletCardIcon,
} from "@/components/icons";
import type { Transaction } from "@/lib/types";
import { fmtDateTime } from "./_helpers";

const FILTER_TABS = [
  { id: "all", labelKey: "all" },
  { id: "pending", labelKey: "pending" },
  { id: "approved", labelKey: "approved" },
  { id: "rejected", labelKey: "rejected" },
  { id: "deposit", labelKey: "deposit" },
  { id: "withdraw", labelKey: "withdraw" },
];

// Tailwind class strings for status pill
function statusBadgeClass(s: string): string {
  if (s === "approved") return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
  if (s === "rejected") return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
  return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400";
}

// Tailwind class strings for type pill + amount color
function typeBadgeClass(type: string): { pill: string; amount: string } {
  if (type === "deposit") return { pill: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400", amount: "text-green-600 dark:text-green-400" };
  if (type === "withdraw") return { pill: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400", amount: "text-red-600 dark:text-red-400" };
  if (type === "subscription") return { pill: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400", amount: "text-purple-600 dark:text-purple-400" };
  if (type === "redeem") return { pill: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400", amount: "text-cyan-600 dark:text-cyan-400" };
  return { pill: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400", amount: "text-blue-600 dark:text-blue-400" };
}

export default function AdminTransactions() {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const { toast } = useToast();

  const [txs, setTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<string>("all");
  const [search, setSearch] = useState("");

  // Action state
  const [rejectTarget, setRejectTarget] = useState<Transaction | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const fetchTxs = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/api/transactions");
      setTxs(res?.transactions || []);
    } catch {
      setTxs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTxs();
  }, [fetchTxs]);

  const filtered = useMemo(() => {
    let list = txs;
    if (filterTab === "pending" || filterTab === "approved" || filterTab === "rejected") {
      list = list.filter((x) => x.status === filterTab);
    } else if (filterTab === "deposit" || filterTab === "withdraw") {
      list = list.filter((x) => x.type === filterTab);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((x) => {
        const u = x.user;
        return (
          (u?.name || "").toLowerCase().includes(q) ||
          (u?.username || "").toLowerCase().includes(q) ||
          (u?.ttid || "").toLowerCase().includes(q) ||
          (x.txId || "").toLowerCase().includes(q) ||
          (x.withdrawNumber || "").toLowerCase().includes(q)
        );
      });
    }
    return list;
  }, [txs, filterTab, search]);

  const handleApprove = async (tx: Transaction) => {
    setApprovingId(tx.id);
    try {
      await api.post(`/api/transactions/${tx.id}/approve`);
      toast({ title: t("success"), description: t("approve") });
      await fetchTxs();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    try {
      await api.post(`/api/transactions/${rejectTarget.id}/reject`, {
        reason: rejectReason.trim() || undefined,
      });
      toast({ title: t("success"), description: t("reject") });
      setRejectTarget(null);
      setRejectReason("");
      await fetchTxs();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold md:text-2xl text-gray-900 dark:text-gray-100">
          {t("transactions")}
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
          {filtered.length} / {txs.length}
        </p>
      </div>

      {/* Filters + search */}
      <div className="space-y-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
                }`}
              >
                {t(tab.labelKey)}
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:max-w-sm">
          <SearchIcon
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("search")}
            className="pl-9"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState Icon={WalletCardIcon} message={t("noData")} />
      ) : (
        <ul className="max-h-[calc(100vh-280px)] space-y-2 overflow-y-auto pr-1">
          {filtered.map((tx) => {
            const u = tx.user;
            const sc = statusBadgeClass(tx.status);
            const tc = typeBadgeClass(tx.type);
            return (
              <li
                key={tx.id}
                className="flex flex-col gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm transition hover:shadow-md md:flex-row md:items-center"
              >
                {/* User block */}
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar className="size-10 shrink-0">
                    <AvatarFallback className="bg-blue-600 text-white">
                      {(u?.name || "?").slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {u?.name || "—"}
                    </p>
                    <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                      @{u?.username || "—"} · {u?.ttid || "—"}
                    </p>
                    <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
                      {fmtDateTime(tx.createdAt, lang)}
                    </p>
                  </div>
                </div>

                {/* Type + amount */}
                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {t("type")}
                    </p>
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${tc.pill}`}>
                      {t(tx.type) || tx.type}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {t("amount")}
                    </p>
                    <p className={`text-sm font-bold ${tc.amount}`}>
                      {tx.type === "withdraw" || tx.type === "manual_adjust" ? "-" : "+"}
                      {formatTaka(Math.abs(tx.amount))}
                      {tx.promoBonus > 0 && (
                        <span className="ml-1 text-[10px] text-green-600 dark:text-green-400">
                          +{formatTaka(tx.promoBonus)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Method + txId */}
                <div className="shrink-0 text-right md:w-40">
                  {tx.method && tx.method !== "system" ? (
                    <span
                      className={`mb-1 mr-1 inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                        tx.method === "bKash"
                          ? "border-pink-300 text-pink-700 dark:border-pink-700 dark:text-pink-400"
                          : "border-orange-300 text-orange-700 dark:border-orange-700 dark:text-orange-400"
                      }`}
                    >
                      {tx.method}
                    </span>
                  ) : null}
                  <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
                    {tx.txId ? `ID: ${tx.txId}` : tx.withdrawNumber ? `Num: ${tx.withdrawNumber}` : "—"}
                  </p>
                  {tx.promoCode ? (
                    <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
                      Promo: {tx.promoCode}
                    </p>
                  ) : null}
                  {tx.reason ? (
                    <p className="truncate text-[10px] italic text-gray-500 dark:text-gray-400">
                      {tx.reason}
                    </p>
                  ) : null}
                </div>

                {/* Status + actions */}
                <div className="flex shrink-0 items-center gap-2 border-t border-gray-200 dark:border-gray-800 pt-3 md:border-l md:border-t-0 md:pl-3 md:pt-0">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${sc}`}
                  >
                    {t(tx.status)}
                  </span>
                  {tx.status === "pending" && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleApprove(tx)}
                        disabled={approvingId === tx.id}
                        title={t("approve")}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20 transition-colors disabled:opacity-50"
                      >
                        <CheckIcon size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTarget(tx);
                          setRejectReason("");
                        }}
                        title={t("reject")}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <XIcon size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Reject dialog */}
      <Dialog
        open={!!rejectTarget}
        onOpenChange={(v) => {
          if (!v) {
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("reject")}</DialogTitle>
            <DialogDescription>{rejectTarget?.user?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs font-semibold">{t("reason")}</Label>
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder={t("reason")}
            />
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              onClick={handleReject}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
            >
              {t("reject")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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

// AvatarImage referenced for completeness
void AvatarImage;
