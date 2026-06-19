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
import { fmtDate, fmtDateTime } from "./_helpers";

const FILTER_TABS = [
  { id: "all", labelKey: "all" },
  { id: "active", labelKey: "active" },
  { id: "banned", labelKey: "cancelled" }, // closest key for "banned"
  { id: "pro", labelKey: "pro" },
  { id: "max", labelKey: "max" },
  { id: "free", labelKey: "free" },
];

// Tailwind class strings for pro status pill
function proBadgeClass(p: string): string {
  if (p === "max") return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400";
  if (p === "pro") return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
  return "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300";
}

// Tailwind class strings for role pill
function roleBadgeClass(r: string): string {
  if (r === "superadmin") return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
  if (r === "admin") return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
  if (r === "moderator") return "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400";
  return "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300";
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
          <h2 className="text-xl font-bold md:text-2xl text-gray-900 dark:text-gray-100">
            {t("users")}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
            {filtered.length} / {users.length}
          </p>
        </div>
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
                {tab.id === "banned" ? "Banned" : t(tab.labelKey)}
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
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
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
    <div className="flex flex-col gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm transition hover:shadow-md">
      <div className="flex items-start gap-3">
        <Avatar className="size-11 shrink-0">
          {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.name} /> : null}
          <AvatarFallback className="bg-blue-600 text-white">
            {(user.name || "?").slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-gray-900 dark:text-gray-100">
              {user.name}
            </p>
            {user.banned && (
              <span className="inline-flex items-center rounded-md bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-800 dark:bg-red-900/30 dark:text-red-400">
                Banned
              </span>
            )}
          </div>
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
            @{user.username} · {user.ttid}
          </p>
          <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
            {user.email} · {user.phone || "—"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${proBadgeClass(user.proStatus)}`}>
          {user.proStatus.toUpperCase()}
        </span>
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${roleBadgeClass(user.role)}`}>
          {user.role}
        </span>
        <span className="rounded-md bg-green-100 px-2 py-0.5 font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
          {formatTaka(user.balance)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-500 dark:text-gray-400">
        <span>
          {t("totalMatches")}: <b className="text-gray-900 dark:text-gray-100">{user.totalMatches}</b>
        </span>
        <span>
          {t("date")}: <b className="text-gray-900 dark:text-gray-100">{fmtDate(user.joinedDate, lang)}</b>
        </span>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-1.5 border-t border-gray-200 dark:border-gray-800 pt-3">
        <button
          type="button"
          onClick={onView}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <SearchIcon size={14} /> {t("viewDetails")}
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <EditIcon size={14} /> {t("edit")}
        </button>
        <button
          type="button"
          onClick={onBalance}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/20 transition-colors"
        >
          <PlusIcon size={14} /> {t("manualAdjust")}
        </button>
        <button
          type="button"
          onClick={onMail}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 transition-colors"
        >
          <MailIcon size={14} /> {t("sendMail")}
        </button>
        {user.banned ? (
          <button
            type="button"
            onClick={onUnban}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20 transition-colors"
          >
            <CheckIcon size={14} /> {t("unbanUser")}
          </button>
        ) : (
          <button
            type="button"
            onClick={onBan}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
          >
            <BanIcon size={14} /> {t("banUser")}
          </button>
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
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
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
        <DialogTitle>{t("viewDetails")}</DialogTitle>
        <DialogDescription>
          @{user.username} · {user.ttid}
        </DialogDescription>
      </DialogHeader>

      {/* Profile */}
      <div className="flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-4">
        <Avatar className="size-14 shrink-0">
          {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.name} /> : null}
          <AvatarFallback className="bg-blue-600 text-white">
            {(user.name || "?").slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-gray-900 dark:text-gray-100">{user.name}</p>
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 font-bold ${proBadgeClass(user.proStatus)}`}>
              {user.proStatus.toUpperCase()}
            </span>
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 font-bold ${roleBadgeClass(user.role)}`}>
              {user.role}
            </span>
            <span className="font-semibold text-green-600 dark:text-green-400">{formatTaka(user.balance)}</span>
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
        <div className="rounded-lg border-l-4 border-red-500 bg-red-50 dark:bg-red-900/20 p-3 text-xs">
          <p className="font-semibold text-red-600 dark:text-red-400">{t("banReasonLabel")}</p>
          <p className="text-gray-600 dark:text-gray-400">{user.banReason}</p>
        </div>
      ) : null}

      {loading ? (
        <Skeleton className="h-32 w-full rounded-lg" />
      ) : detail ? (
        <>
          {/* Match history */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {t("matchHistory")} · {detail.registrations?.length || 0}
            </p>
            <ul className="max-h-40 space-y-1 overflow-y-auto pr-1 text-xs">
              {(detail.registrations || []).slice(0, 10).map((r: any) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between rounded-lg bg-gray-100 dark:bg-gray-800 p-2"
                >
                  <span className="truncate text-gray-900 dark:text-gray-100">{r.tournamentName}</span>
                  <span className="shrink-0 text-[10px] text-gray-500 dark:text-gray-400">
                    {fmtDateTime(r.createdAt, lang)}
                  </span>
                </li>
              ))}
              {(detail.registrations || []).length === 0 && (
                <li className="text-gray-500 dark:text-gray-400">{t("noHistory")}</li>
              )}
            </ul>
          </div>

          {/* Subscriptions */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {t("subscriptions")} · {detail.subscriptions?.length || 0}
            </p>
            <ul className="max-h-40 space-y-1 overflow-y-auto pr-1 text-xs">
              {(detail.subscriptions || []).slice(0, 10).map((s: any) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between rounded-lg bg-gray-100 dark:bg-gray-800 p-2"
                >
                  <span className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      s.plan === "max"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
                        : "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                    }`}>
                      {s.plan.toUpperCase()}
                    </span>
                    {s.active ? "Active" : "Inactive"}
                  </span>
                  <span className="shrink-0 text-[10px] text-gray-500 dark:text-gray-400">
                    {fmtDate(s.expiryDate, lang)}
                  </span>
                </li>
              ))}
              {(detail.subscriptions || []).length === 0 && (
                <li className="text-gray-500 dark:text-gray-400">{t("noData")}</li>
              )}
            </ul>
          </div>
        </>
      ) : null}

      <DialogFooter>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors"
        >
          {t("close")}
        </button>
        <button
          type="button"
          onClick={() => onEdit(user)}
          className="inline-flex items-center gap-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
        >
          <EditIcon size={14} /> {t("edit")}
        </button>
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("edit")} · {user?.username}</DialogTitle>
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
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={submit}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {saving ? t("loading") : t("save")}
          </button>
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-red-600 dark:text-red-400">{t("banUser")} · {user?.username}</DialogTitle>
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
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={submit}
            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {saving ? t("loading") : t("banUser")}
          </button>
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("manualAdjust")}</DialogTitle>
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
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={submit}
            className={`px-4 py-2 text-white rounded-lg font-medium transition-colors disabled:opacity-50 ${
              action === "add"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {saving ? t("loading") : action === "add" ? t("add") : t("deduct")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Stat ----------
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
      <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</p>
      <p className="truncate text-sm font-bold text-gray-900 dark:text-gray-100">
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
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 py-12 text-center shadow-sm">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 text-gray-400 dark:bg-gray-800">
        <Icon size={28} />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
    </div>
  );
}
