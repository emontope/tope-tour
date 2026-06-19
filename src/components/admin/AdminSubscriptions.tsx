"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { fmtDate, toDateInput, NAVY, BLUE, GOLD, RED, GREEN } from "./_helpers";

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
          <h2 className="text-xl font-bold md:text-2xl" style={{ color: NAVY }}>
            {t("subscriptions")}
          </h2>
          <p className="text-xs text-[var(--theme-subtext)] md:text-sm">
            {t("currentSubscribers")} · {subs.length}
          </p>
        </div>
        <Button
          onClick={() => setIssueOpen(true)}
          className="btn-glow gap-2 text-white"
          style={{ background: NAVY }}
        >
          <PlusIcon size={16} /> {t("issueSubscription")}
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5">
        {(["pro", "max"] as const).map((id) => {
          const active = tab === id;
          const count = id === "pro" ? allProCount : allMaxCount;
          const color = id === "pro" ? BLUE : GOLD;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-all"
              style={{
                background: active ? color : "rgba(0,0,0,0.05)",
                color: active ? "#fff" : "var(--theme-subtext)",
              }}
            >
              <CrownIcon size={12} className="mr-1 inline" /> {t(id)} · {count}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState Icon={CrownIcon} message={t("noData")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s) => {
            const isExpired = new Date(s.expiryDate) < new Date();
            const planColor = s.plan === "max" ? GOLD : BLUE;
            return (
              <div key={s.id} className="glass hover-lift flex flex-col gap-3 p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="size-11 shrink-0">
                    <AvatarFallback style={{ background: planColor, color: "#fff" }}>
                      {(s.user?.name || "?").slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold" style={{ color: NAVY }}>
                      {s.user?.name || "—"}
                    </p>
                    <p className="truncate text-xs text-[var(--theme-subtext)]">
                      @{s.user?.username || "—"} · {s.user?.ttid || "—"}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="border-transparent text-white"
                    style={{ background: planColor }}
                  >
                    {s.plan.toUpperCase()}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-black/5 p-2 dark:bg-white/10">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--theme-subtext)]">
                      {t("date")}
                    </p>
                    <p className="font-bold" style={{ color: NAVY }}>
                      {fmtDate(s.purchaseDate, lang)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-black/5 p-2 dark:bg-white/10">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--theme-subtext)]">
                      {t("expiryDate")}
                    </p>
                    <p
                      className="font-bold"
                      style={{ color: isExpired ? RED : NAVY }}
                    >
                      {fmtDate(s.expiryDate, lang)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-black/5 pt-3 dark:border-white/10">
                  <span className="text-xs text-[var(--theme-subtext)]">
                    {formatTaka(s.amount)}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ background: s.active && !isExpired ? GREEN : "#9CA3AF" }}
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
      <DialogContent className="glass-strong max-w-md">
        <DialogHeader>
          <DialogTitle style={{ color: NAVY }}>{t("issueSubscription")}</DialogTitle>
          <DialogDescription>{t("subscriptions")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* Recipient picker */}
          {recipient ? (
            <div className="flex items-center gap-2 rounded-lg border border-black/10 bg-black/5 p-2 dark:border-white/10 dark:bg-white/10">
              <Avatar className="size-8 shrink-0">
                {recipient.avatarUrl ? (
                  <AvatarImage src={recipient.avatarUrl} alt={recipient.name} />
                ) : null}
                <AvatarFallback style={{ background: NAVY, color: "#fff" }}>
                  {(recipient.name || "?").slice(0, 1).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{recipient.name}</p>
                <p className="truncate text-[10px] text-[var(--theme-subtext)]">
                  @{recipient.username} · {recipient.ttid}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 px-2 text-red-600"
                onClick={() => {
                  setRecipient(null);
                  setSearchQ("");
                }}
              >
                {t("cancel")}
              </Button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("player")}</Label>
              <div className="relative">
                <SearchIcon
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--theme-subtext)]"
                />
                <Input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder={t("search")}
                  className="pl-9"
                />
              </div>
              {searching ? (
                <Skeleton className="h-16 w-full rounded-xl" />
              ) : results.length > 0 ? (
                <ul className="tt-scroll max-h-48 space-y-1 overflow-y-auto">
                  {results.map((u) => (
                    <li key={u.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setRecipient(u);
                          setSearchQ(u.name);
                          setResults([]);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg p-2 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <Avatar className="size-7 shrink-0">
                          {u.avatarUrl ? (
                            <AvatarImage src={u.avatarUrl} alt={u.name} />
                          ) : null}
                          <AvatarFallback style={{ background: NAVY, color: "#fff" }}>
                            {(u.name || "?").slice(0, 1).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold">{u.name}</p>
                          <p className="truncate text-[10px] text-[var(--theme-subtext)]">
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
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button disabled={saving || !recipient} onClick={submit} style={{ background: NAVY }} className="text-white">
            {saving ? t("loading") : t("issue")}
          </Button>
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
    <div className="glass flex flex-col items-center justify-center gap-3 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/5 text-[var(--theme-subtext)] dark:bg-white/10">
        <Icon size={28} />
      </div>
      <p className="text-sm text-[var(--theme-subtext)]">{message}</p>
    </div>
  );
}
