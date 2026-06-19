"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  PlusIcon,
  CrownIcon,
  SearchIcon,
} from "@/components/icons";
import type { Subscription } from "@/lib/types";
import { fmtDate, toDateInput } from "./_helpers";

interface ListedSub extends Subscription {
  user?: { name: string; username: string; ttid: string };
}

interface SearchedUser {
  id: string;
  name: string;
  username: string;
  ttid: string;
  email: string;
  avatarUrl: string | null;
}

// Tailwind class strings for plan pill
function planBadgeClass(plan: "pro" | "max"): string {
  return plan === "max"
    ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
    : "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
}

export default function AdminSubscriptions() {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const { toast } = useToast();

  const [subs, setSubs] = useState<ListedSub[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"pro" | "max">("pro");
  const [issueOpen, setIssueOpen] = useState(false);

  const fetchSubs = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/api/subscriptions");
      setSubs(res?.subscriptions || []);
    } catch {
      setSubs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubs();
  }, [fetchSubs]);

  const filtered = useMemo(() => {
    return subs.filter((s) => s.plan === tab);
  }, [subs, tab]);

  const allProCount = subs.filter((s) => s.plan === "pro").length;
  const allMaxCount = subs.filter((s) => s.plan === "max").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold md:text-2xl text-gray-900 dark:text-gray-100">
            {t("subscriptions")}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
            {t("currentSubscribers")} · {subs.length}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIssueOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
        >
          <PlusIcon size={16} /> {t("issueSubscription")}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5">
        {(["pro", "max"] as const).map((id) => {
          const active = tab === id;
          const count = id === "pro" ? allProCount : allMaxCount;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? id === "max"
                    ? "bg-amber-500 text-white"
                    : "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
              }`}
            >
              <CrownIcon size={12} className="mr-1 inline" /> {t(id)} · {count}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState Icon={CrownIcon} message={t("noData")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s) => {
            const isExpired = new Date(s.expiryDate) < new Date();
            return (
              <div key={s.id} className="flex flex-col gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm transition hover:shadow-md">
                <div className="flex items-start gap-3">
                  <Avatar className="size-11 shrink-0">
                    <AvatarFallback
                      className={
                        s.plan === "max"
                          ? "bg-amber-500 text-white"
                          : "bg-blue-600 text-white"
                      }
                    >
                      {(s.user?.name || "?").slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-gray-900 dark:text-gray-100">
                      {s.user?.name || "—"}
                    </p>
                    <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                      @{s.user?.username || "—"} · {s.user?.ttid || "—"}
                    </p>
                  </div>
                  <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${planBadgeClass(s.plan)}`}>
                    {s.plan.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
                    <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {t("date")}
                    </p>
                    <p className="font-bold text-gray-900 dark:text-gray-100">
                      {fmtDate(s.purchaseDate, lang)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
                    <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {t("expiryDate")}
                    </p>
                    <p
                      className={`font-bold ${
                        isExpired
                          ? "text-red-600 dark:text-red-400"
                          : "text-gray-900 dark:text-gray-100"
                      }`}
                    >
                      {fmtDate(s.expiryDate, lang)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-800 pt-3">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatTaka(s.amount)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      s.active && !isExpired
                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {s.active && !isExpired ? t("active") : "Expired"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <IssueDialog
        open={issueOpen}
        onOpenChange={setIssueOpen}
        onIssued={async () => {
          setIssueOpen(false);
          await fetchSubs();
        }}
      />
    </div>
  );
}

// ---------- Issue Dialog ----------
function IssueDialog({
  open,
  onOpenChange,
  onIssued,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onIssued: () => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const [searchQ, setSearchQ] = useState("");
  const [results, setResults] = useState<SearchedUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [recipient, setRecipient] = useState<SearchedUser | null>(null);
  const [plan, setPlan] = useState<"pro" | "max">("pro");
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return toDateInput(d.toISOString());
  });
  const [saving, setSaving] = useState(false);

  // Reset on open
  useEffect(() => {
    if (open) {
      setSearchQ("");
      setResults([]);
      setRecipient(null);
      setPlan("pro");
      const d = new Date();
      d.setDate(d.getDate() + 30);
      setExpiryDate(toDateInput(d.toISOString()));
    }
  }, [open]);

  // Debounced search
  useEffect(() => {
    const q = searchQ.trim();
    if (!q) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const id = setTimeout(async () => {
      try {
        const res: any = await api.get(`/api/mail/search?q=${encodeURIComponent(q)}`);
        setResults(res?.users || []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [searchQ]);

  const submit = async () => {
    if (!recipient) {
      toast({ title: t("error"), description: t("select"), variant: "destructive" });
      return;
    }
    if (!expiryDate) {
      toast({ title: t("error"), description: t("expiryDate"), variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/subscriptions/issue", {
        userId: recipient.id,
        plan,
        expiryDate: new Date(expiryDate).toISOString(),
      });
      toast({
        title: t("success"),
        description: `${t("issue")} ${plan.toUpperCase()} · ${recipient.username}`,
      });
      onIssued();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("issueSubscription")}</DialogTitle>
          <DialogDescription>{t("subscriptions")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* Recipient picker */}
          {recipient ? (
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-2">
              <Avatar className="size-8 shrink-0">
                {recipient.avatarUrl ? (
                  <AvatarImage src={recipient.avatarUrl} alt={recipient.name} />
                ) : null}
                <AvatarFallback className="bg-blue-600 text-white">
                  {(recipient.name || "?").slice(0, 1).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{recipient.name}</p>
                <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
                  @{recipient.username} · {recipient.ttid}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRecipient(null);
                  setSearchQ("");
                }}
                className="inline-flex h-8 items-center rounded-lg px-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
              >
                {t("cancel")}
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("player")}</Label>
              <div className="relative">
                <SearchIcon
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <Input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder={t("search")}
                  className="pl-9"
                />
              </div>
              {searching ? (
                <Skeleton className="h-16 w-full rounded-lg" />
              ) : results.length > 0 ? (
                <ul className="max-h-48 space-y-1 overflow-y-auto">
                  {results.map((u) => (
                    <li key={u.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setRecipient(u);
                          setSearchQ(u.name);
                          setResults([]);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg p-2 text-left transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <Avatar className="size-7 shrink-0">
                          {u.avatarUrl ? (
                            <AvatarImage src={u.avatarUrl} alt={u.name} />
                          ) : null}
                          <AvatarFallback className="bg-blue-600 text-white">
                            {(u.name || "?").slice(0, 1).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">{u.name}</p>
                          <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
                            @{u.username} · {u.ttid}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}

          {/* Plan + expiry */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("plan")}</Label>
              <Select value={plan} onValueChange={(v) => setPlan(v as "pro" | "max")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pro">{t("pro")}</SelectItem>
                  <SelectItem value="max">{t("max")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("expiryDate")}</Label>
              <Input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            disabled={saving || !recipient}
            onClick={submit}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? t("loading") : t("issue")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
