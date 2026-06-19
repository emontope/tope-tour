"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { fmtDateTime, NAVY, GREEN, AMBER, RED } from "./_helpers";

const FILTER_TABS = [
  { id: "all", labelKey: "all" },
  { id: "pending", labelKey: "pending" },
  { id: "approved", labelKey: "approved" },
  { id: "rejected", labelKey: "rejected" },
  { id: "deposit", labelKey: "deposit" },
  { id: "withdraw", labelKey: "withdraw" },
];

function statusColor(s: string): string {
  return s === "approved" ? GREEN : s === "rejected" ? RED : AMBER;
}

function typeColor(type: string): string {
  if (type === "deposit") return GREEN;
  if (type === "withdraw") return RED;
  if (type === "subscription") return "#7C3AED";
  if (type === "redeem") return "#0891B2";
  return NAVY;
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
        <h2 className="text-xl font-bold md:text-2xl" style={{ color: NAVY }}>
          {t("transactions")}
        </h2>
        <p className="text-xs text-[var(--theme-subtext)] md:text-sm">
          {filtered.length} / {txs.length}
        </p>
      </div>

      {/* Filters + search */}
      <div className="space-y-2">
        <div className="tt-scroll flex gap-1.5 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "text-white shadow-md"
                    : "bg-black/5 text-[var(--theme-subtext)] hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20"
                }`}
                style={active ? { background: NAVY } : undefined}
              >
                {t(tab.labelKey)}
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:max-w-sm">
          <SearchIcon
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--theme-subtext)]"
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
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState Icon={WalletCardIcon} message={t("noData")} />
      ) : (
        <ul className="tt-scroll max-h-[calc(100vh-280px)] space-y-2 overflow-y-auto pr-1">
          {filtered.map((tx) => {
            const u = tx.user;
            const sc = statusColor(tx.status);
            const tc = typeColor(tx.type);
            return (
              <li
                key={tx.id}
                className="glass hover-lift flex flex-col gap-3 p-4 md:flex-row md:items-center"
              >
                {/* User block */}
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar className="size-10 shrink-0">
                    <AvatarFallback style={{ background: NAVY, color: "#fff" }}>
                      {(u?.name || "?").slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {u?.name || "—"}
                    </p>
                    <p className="truncate text-xs text-[var(--theme-subtext)]">
                      @{u?.username || "—"} · {u?.ttid || "—"}
                    </p>
                    <p className="truncate text-[10px] text-[var(--theme-subtext)]">
                      {fmtDateTime(tx.createdAt, lang)}
                    </p>
                  </div>
                </div>

                {/* Type + amount */}
                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--theme-subtext)]">
                      {t("type")}
                    </p>
                    <Badge
                      variant="outline"
                      className="border-transparent text-white"
                      style={{ background: tc }}
                    >
                      {t(tx.type) || tx.type}
                    </Badge>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--theme-subtext)]">
                      {t("amount")}
                    </p>
                    <p
                      className="text-sm font-bold"
                      style={{ color: tc }}
                    >
                      {tx.type === "withdraw" || tx.type === "manual_adjust" ? "-" : "+"}
                      {formatTaka(Math.abs(tx.amount))}
                      {tx.promoBonus > 0 && (
                        <span className="ml-1 text-[10px] text-green-600">
                          +{formatTaka(tx.promoBonus)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Method + txId */}
                <div className="shrink-0 text-right md:w-40">
                  {tx.method && tx.method !== "system" ? (
                    <Badge
                      variant="outline"
                      className="mb-1 mr-1 text-[10px]"
                      style={{
                        borderColor:
                          tx.method === "bKash" ? "#E2136E" : "#F47216",
                        color: tx.method === "bKash" ? "#E2136E" : "#F47216",
                      }}
                    >
                      {tx.method}
                    </Badge>
                  ) : null}
                  <p className="truncate text-[10px] text-[var(--theme-subtext)]">
                    {tx.txId ? `ID: ${tx.txId}` : tx.withdrawNumber ? `Num: ${tx.withdrawNumber}` : "—"}
                  </p>
                  {tx.promoCode ? (
                    <p className="truncate text-[10px] text-[var(--theme-subtext)]">
                      Promo: {tx.promoCode}
                    </p>
                  ) : null}
                  {tx.reason ? (
                    <p className="truncate text-[10px] italic text-[var(--theme-subtext)]">
                      {tx.reason}
                    </p>
                  ) : null}
                </div>

                {/* Status + actions */}
                <div className="flex shrink-0 items-center gap-2 border-t border-black/5 pt-3 md:border-l md:border-t-0 md:pl-3 md:pt-0 dark:border-white/10">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ background: sc }}
                  >
                    {t(tx.status)}
                  </span>
                  {tx.status === "pending" && (
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-green-600"
                        onClick={() => handleApprove(tx)}
                        disabled={approvingId === tx.id}
                        title={t("approve")}
                      >
                        <CheckIcon size={16} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-red-600"
                        onClick={() => {
                          setRejectTarget(tx);
                          setRejectReason("");
                        }}
                        title={t("reject")}
                      >
                        <XIcon size={16} />
                      </Button>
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
        <DialogContent className="glass-strong max-w-md">
          <DialogHeader>
            <DialogTitle style={{ color: NAVY }}>{t("reject")}</DialogTitle>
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
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={handleReject}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {t("reject")}
            </Button>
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
    <div className="glass flex flex-col items-center justify-center gap-3 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/5 text-[var(--theme-subtext)] dark:bg-white/10">
        <Icon size={28} />
      </div>
      <p className="text-sm text-[var(--theme-subtext)]">{message}</p>
    </div>
  );
}

// AvatarImage referenced for completeness
void AvatarImage;
