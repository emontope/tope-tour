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
  UsersIcon,
  SearchIcon,
  EditIcon,
  BanIcon,
  CheckIcon,
  MailIcon,
  PlusIcon,
} from "@/components/icons";
import type { SafeUser, Role, ProStatus } from "@/lib/types";
import { fmtDate, fmtDateTime, NAVY, GREEN, AMBER, RED, BLUE, GOLD } from "./_helpers";

const FILTER_TABS = [
  { id: "all", labelKey: "all" },
  { id: "active", labelKey: "active" },
  { id: "banned", labelKey: "cancelled" }, // closest key for "banned"
  { id: "pro", labelKey: "pro" },
  { id: "max", labelKey: "max" },
  { id: "free", labelKey: "free" },
];

function proColor(p: string): string {
  return p === "max" ? GOLD : p === "pro" ? BLUE : "#9CA3AF";
}
function roleColor(r: string): string {
  return r === "superadmin" ? "#7C3AED" : r === "admin" ? NAVY : r === "moderator" ? "#0891B2" : "#9CA3AF";
}

export default function AdminUsers() {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const setAdminTab = useAppStore((s) => s.setAdminTab);
  const patchUserStore = useAppStore((s) => s.patchUser);
  const currentUser = useAppStore((s) => s.user);
  const { toast } = useToast();

  const [users, setUsers] = useState<SafeUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<string>("all");
  const [search, setSearch] = useState("");

  // Dialog state
  const [detail, setDetail] = useState<SafeUser | null>(null);
  const [editing, setEditing] = useState<SafeUser | null>(null);
  const [banTarget, setBanTarget] = useState<SafeUser | null>(null);
  const [balanceTarget, setBalanceTarget] = useState<SafeUser | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterTab === "active" || filterTab === "banned") params.set("filter", filterTab);
      else if (filterTab === "pro" || filterTab === "max" || filterTab === "free") params.set("filter", filterTab);
      const url = `/api/users${params.toString() ? `?${params.toString()}` : ""}`;
      const res: any = await api.get(url);
      setUsers(res?.users || []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [filterTab]);

  useEffect(() => {
    const id = setTimeout(fetchUsers, 200);
    return () => clearTimeout(id);
  }, [fetchUsers]);

  const filtered = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.ttid.toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q)
    );
  }, [users, search]);

  const openMailFor = (user: SafeUser) => {
    try {
      sessionStorage.setItem("adminMailRecipient", JSON.stringify({ id: user.id, name: user.name }));
    } catch {
      // ignore
    }
    setAdminTab("mail");
  };

  const handleBan = async (reason: string) => {
    if (!banTarget) return;
    try {
      await api.post(`/api/users/${banTarget.id}/ban`, { reason });
      toast({ title: t("success"), description: `${t("banUser")} · ${banTarget.username}` });
      setBanTarget(null);
      await fetchUsers();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  const handleUnban = async (user: SafeUser) => {
    try {
      await api.post(`/api/users/${user.id}/unban`);
      toast({ title: t("success"), description: `${t("unbanUser")} · ${user.username}` });
      await fetchUsers();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  // Keep store in sync if admin edits self
  const onUserSaved = (saved: SafeUser) => {
    if (currentUser?.id === saved.id) patchUserStore(saved);
    setEditing(null);
    setDetail(saved);
    fetchUsers();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold md:text-2xl" style={{ color: NAVY }}>
            {t("users")}
          </h2>
          <p className="text-xs text-[var(--theme-subtext)] md:text-sm">
            {filtered.length} / {users.length}
          </p>
        </div>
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
                {tab.id === "banned" ? "Banned" : t(tab.labelKey)}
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
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState Icon={UsersIcon} message={t("noData")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((u) => (
            <UserCard
              key={u.id}
              user={u}
              lang={lang}
              onView={() => setDetail(u)}
              onEdit={() => setEditing(u)}
              onBan={() => setBanTarget(u)}
              onUnban={() => handleUnban(u)}
              onBalance={() => setBalanceTarget(u)}
              onMail={() => openMailFor(u)}
              t={t}
            />
          ))}
        </div>
      )}

      {/* Detail dialog */}
      <UserDetailDialog
        user={detail}
        onOpenChange={(v) => !v && setDetail(null)}
        onEdit={(u) => {
          setDetail(null);
          setEditing(u);
        }}
      />

      {/* Edit dialog */}
      <UserEditDialog
        user={editing}
        onOpenChange={(v) => !v && setEditing(null)}
        onSaved={onUserSaved}
      />

      {/* Ban dialog */}
      <BanDialog
        user={banTarget}
        onOpenChange={(v) => !v && setBanTarget(null)}
        onConfirm={handleBan}
      />

      {/* Balance dialog */}
      <BalanceDialog
        user={balanceTarget}
        onOpenChange={(v) => !v && setBalanceTarget(null)}
        onDone={async () => {
          setBalanceTarget(null);
          await fetchUsers();
        }}
      />

      {/* silence unused */}
      <span className="hidden">{t("resetPassword")}</span>
    </div>
  );
}

// ---------- User Card ----------
function UserCard({
  user,
  lang,
  onView,
  onEdit,
  onBan,
  onUnban,
  onBalance,
  onMail,
  t,
}: {
  user: SafeUser;
  lang: string;
  onView: () => void;
  onEdit: () => void;
  onBan: () => void;
  onUnban: () => void;
  onBalance: () => void;
  onMail: () => void;
  t: (k: string) => string;
}) {
  return (
    <div className="glass hover-lift flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <Avatar className="size-11 shrink-0">
          {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.name} /> : null}
          <AvatarFallback style={{ background: NAVY, color: "#fff" }}>
            {(user.name || "?").slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold" style={{ color: NAVY }}>
              {user.name}
            </p>
            {user.banned && (
              <Badge className="border-transparent bg-red-600 text-[10px] text-white">
                Banned
              </Badge>
            )}
          </div>
          <p className="truncate text-xs text-[var(--theme-subtext)]">
            @{user.username} · {user.ttid}
          </p>
          <p className="truncate text-[10px] text-[var(--theme-subtext)]">
            {user.email} · {user.phone || "—"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <Badge
          variant="outline"
          className="border-transparent text-white"
          style={{ background: proColor(user.proStatus) }}
        >
          {user.proStatus.toUpperCase()}
        </Badge>
        <Badge
          variant="outline"
          className="border-transparent text-white"
          style={{ background: roleColor(user.role) }}
        >
          {user.role}
        </Badge>
        <span className="rounded-full bg-black/5 px-2 py-0.5 font-semibold text-green-600 dark:bg-white/10">
          {formatTaka(user.balance)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--theme-subtext)]">
        <span>
          {t("totalMatches")}: <b style={{ color: NAVY }}>{user.totalMatches}</b>
        </span>
        <span>
          {t("date")}: <b style={{ color: NAVY }}>{fmtDate(user.joinedDate, lang)}</b>
        </span>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-1.5 border-t border-black/5 pt-3 dark:border-white/10">
        <Button size="sm" variant="ghost" className="h-8 gap-1 px-2" onClick={onView}>
          <SearchIcon size={14} /> {t("viewDetails")}
        </Button>
        <Button size="sm" variant="ghost" className="h-8 gap-1 px-2" onClick={onEdit}>
          <EditIcon size={14} /> {t("edit")}
        </Button>
        <Button size="sm" variant="ghost" className="h-8 gap-1 px-2 text-amber-600" onClick={onBalance}>
          <PlusIcon size={14} /> {t("manualAdjust")}
        </Button>
        <Button size="sm" variant="ghost" className="h-8 gap-1 px-2 text-blue-600" onClick={onMail}>
          <MailIcon size={14} /> {t("sendMail")}
        </Button>
        {user.banned ? (
          <Button size="sm" variant="ghost" className="h-8 gap-1 px-2 text-green-600" onClick={onUnban}>
            <CheckIcon size={14} /> {t("unbanUser")}
          </Button>
        ) : (
          <Button size="sm" variant="ghost" className="h-8 gap-1 px-2 text-red-600" onClick={onBan}>
            <BanIcon size={14} /> {t("banUser")}
          </Button>
        )}
      </div>
    </div>
  );
}

// ---------- Detail dialog ----------
function UserDetailDialog({
  user,
  onOpenChange,
  onEdit,
}: {
  user: SafeUser | null;
  onOpenChange: (v: boolean) => void;
  onEdit: (u: SafeUser) => void;
}) {
  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-h-[90vh] max-w-2xl overflow-y-auto">
        {user ? (
          <UserDetailBody
            key={user.id}
            user={user}
            onClose={() => onOpenChange(false)}
            onEdit={onEdit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function UserDetailBody({
  user,
  onClose,
  onEdit,
}: {
  user: SafeUser;
  onClose: () => void;
  onEdit: (u: SafeUser) => void;
}) {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/api/users/${user.id}`)
      .then((res: any) => {
        if (!cancelled) setDetail(res?.user || null);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  return (
    <>
      <DialogHeader>
        <DialogTitle style={{ color: NAVY }}>{t("viewDetails")}</DialogTitle>
        <DialogDescription>
          @{user.username} · {user.ttid}
        </DialogDescription>
      </DialogHeader>

      {/* Profile */}
      <div className="glass flex items-center gap-3 p-4">
        <Avatar className="size-14 shrink-0">
          {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.name} /> : null}
          <AvatarFallback style={{ background: NAVY, color: "#fff" }}>
            {(user.name || "?").slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold">{user.name}</p>
          <p className="truncate text-xs text-[var(--theme-subtext)]">{user.email}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
            <Badge variant="outline" className="border-transparent text-white" style={{ background: proColor(user.proStatus) }}>
              {user.proStatus.toUpperCase()}
            </Badge>
            <Badge variant="outline" className="border-transparent text-white" style={{ background: roleColor(user.role) }}>
              {user.role}
            </Badge>
            <span className="font-semibold text-green-600">{formatTaka(user.balance)}</span>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
        <Stat label={t("totalMatches")} value={String(user.totalMatches)} />
        <Stat label="Score" value={String(user.totalScore)} />
        <Stat label={t("date")} value={fmtDate(user.joinedDate, lang)} />
        <Stat
          label={t("expiresOn")}
          value={user.proExpiry ? fmtDate(user.proExpiry, lang) : "—"}
        />
      </div>

      {user.banReason ? (
        <div className="glass rounded-xl border-l-4 border-red-500 p-3 text-xs">
          <p className="font-semibold text-red-600">{t("banReasonLabel")}</p>
          <p className="text-[var(--theme-subtext)]">{user.banReason}</p>
        </div>
      ) : null}

      {loading ? (
        <Skeleton className="h-32 w-full rounded-xl" />
      ) : detail ? (
        <>
          {/* Match history */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--theme-subtext)]">
              {t("matchHistory")} · {detail.registrations?.length || 0}
            </p>
            <ul className="tt-scroll max-h-40 space-y-1 overflow-y-auto pr-1 text-xs">
              {(detail.registrations || []).slice(0, 10).map((r: any) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between rounded-lg bg-black/5 p-2 dark:bg-white/5"
                >
                  <span className="truncate">{r.tournamentName}</span>
                  <span className="shrink-0 text-[10px] text-[var(--theme-subtext)]">
                    {fmtDateTime(r.createdAt, lang)}
                  </span>
                </li>
              ))}
              {(detail.registrations || []).length === 0 && (
                <li className="text-[var(--theme-subtext)]">{t("noHistory")}</li>
              )}
            </ul>
          </div>

          {/* Subscriptions */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--theme-subtext)]">
              {t("subscriptions")} · {detail.subscriptions?.length || 0}
            </p>
            <ul className="tt-scroll max-h-40 space-y-1 overflow-y-auto pr-1 text-xs">
              {(detail.subscriptions || []).slice(0, 10).map((s: any) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between rounded-lg bg-black/5 p-2 dark:bg-white/5"
                >
                  <span>
                    <Badge variant="outline" className="mr-2 border-transparent text-white" style={{ background: s.plan === "max" ? GOLD : BLUE }}>
                      {s.plan.toUpperCase()}
                    </Badge>
                    {s.active ? "Active" : "Inactive"}
                  </span>
                  <span className="shrink-0 text-[10px] text-[var(--theme-subtext)]">
                    {fmtDate(s.expiryDate, lang)}
                  </span>
                </li>
              ))}
              {(detail.subscriptions || []).length === 0 && (
                <li className="text-[var(--theme-subtext)]">{t("noData")}</li>
              )}
            </ul>
          </div>
        </>
      ) : null}

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("close")}
        </Button>
        <Button onClick={() => onEdit(user)} style={{ background: NAVY }} className="text-white">
          <EditIcon size={14} /> {t("edit")}
        </Button>
      </DialogFooter>
    </>
  );
}

// ---------- Edit dialog ----------
function UserEditDialog({
  user,
  onOpenChange,
  onSaved,
}: {
  user: SafeUser | null;
  onOpenChange: (v: boolean) => void;
  onSaved: (u: SafeUser) => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [proStatus, setProStatus] = useState<ProStatus>("free");
  const [role, setRole] = useState<Role>("player");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || "");
      setProStatus(user.proStatus);
      setRole(user.role);
    }
  }, [user]);

  const submit = async () => {
    if (!user) return;
    if (!name.trim()) {
      toast({ title: t("error"), description: "Name required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const res: any = await api.patch(`/api/users/${user.id}`, {
        name: name.trim(),
        phone: phone.trim() || null,
        proStatus,
        role,
      });
      toast({ title: t("success"), description: t("update") });
      onSaved(res?.user ? { ...user, ...res.user } : user);
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-w-md">
        <DialogHeader>
          <DialogTitle style={{ color: NAVY }}>{t("edit")} · {user?.username}</DialogTitle>
          <DialogDescription>{user?.email}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("fullName")}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("phone")}</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("plan")}</Label>
              <Select value={proStatus} onValueChange={(v) => setProStatus(v as ProStatus)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">{t("free")}</SelectItem>
                  <SelectItem value="pro">{t("pro")}</SelectItem>
                  <SelectItem value="max">{t("max")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("role")}</Label>
              <Select value={role} onValueChange={(v) => setRole(v as Role)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="player">Player</SelectItem>
                  <SelectItem value="moderator">{t("moderator")}</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="superadmin">{t("superadmin")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button disabled={saving} onClick={submit} style={{ background: NAVY }} className="text-white">
            {saving ? t("loading") : t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Ban dialog ----------
function BanDialog({
  user,
  onOpenChange,
  onConfirm,
}: {
  user: SafeUser | null;
  onOpenChange: (v: boolean) => void;
  onConfirm: (reason: string) => void;
}) {
  const t = useT();
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setReason("");
  }, [user]);

  const submit = async () => {
    setSaving(true);
    try {
      await onConfirm(reason.trim() || "Banned by admin");
      setReason("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-w-md">
        <DialogHeader>
          <DialogTitle style={{ color: RED }}>{t("banUser")} · {user?.username}</DialogTitle>
          <DialogDescription>{user?.email}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">{t("banReasonLabel")}</Label>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder={t("banReasonLabel")}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button disabled={saving} onClick={submit} className="bg-red-600 text-white hover:bg-red-700">
            {saving ? t("loading") : t("banUser")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Balance dialog ----------
function BalanceDialog({
  user,
  onOpenChange,
  onDone,
}: {
  user: SafeUser | null;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const [action, setAction] = useState<"add" | "deduct">("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setAction("add");
      setAmount("");
      setReason("");
    }
  }, [user]);

  const submit = async () => {
    if (!user) return;
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast({ title: t("error"), description: "Invalid amount", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await api.post(`/api/users/${user.id}/balance`, {
        action,
        amount: amt,
        reason: reason.trim() || undefined,
      });
      toast({
        title: t("success"),
        description: `${action === "add" ? "+" : "-"}${formatTaka(amt)}`,
      });
      onDone();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-w-md">
        <DialogHeader>
          <DialogTitle style={{ color: NAVY }}>{t("manualAdjust")}</DialogTitle>
          <DialogDescription>
            {user?.username} · {formatTaka(user?.balance || 0)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("addOrDeduct")}</Label>
            <Select value={action} onValueChange={(v) => setAction(v as "add" | "deduct")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add">{t("add")}</SelectItem>
                <SelectItem value="deduct">{t("deduct")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("amount")} (৳)</Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="100"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("reason")}</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder={t("reason")}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button
            disabled={saving}
            onClick={submit}
            style={{
              background: action === "add" ? GREEN : RED,
            }}
            className="text-white"
          >
            {saving ? t("loading") : action === "add" ? t("add") : t("deduct")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Stat ----------
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/5 p-2 dark:bg-white/10">
      <p className="text-[10px] uppercase tracking-wider text-[var(--theme-subtext)]">{label}</p>
      <p className="truncate text-sm font-bold" style={{ color: NAVY }}>
        {value}
      </p>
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

// silence unused imports
void AMBER;
