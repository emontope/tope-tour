"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  BanIcon,
  FlagIcon,
  CheckIcon,
  RefreshIcon,
  UsersIcon,
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  GamepadIcon,
} from "@/components/icons";
import type { Tournament, TournamentType, TournamentStatus } from "@/lib/types";
import {
  fmtDateTime,
  toDateInput,
  toTimeInput,
  combineDateTime,
} from "./_helpers";

const STATUS_TABS: { id: string; labelKey: string; status?: TournamentStatus }[] = [
  { id: "all", labelKey: "all" },
  { id: "upcoming", labelKey: "upcoming", status: "upcoming" },
  { id: "active", labelKey: "active", status: "active" },
  { id: "completed", labelKey: "completed", status: "completed" },
  { id: "cancelled", labelKey: "cancelled", status: "cancelled" },
];

const TYPE_TABS: { id: string; labelKey: string }[] = [
  { id: "all", labelKey: "all" },
  { id: "BR", labelKey: "battleRoyale" },
  { id: "CS", labelKey: "clashSquad" },
  { id: "LW", labelKey: "loneWolf" },
  { id: "1v1", labelKey: "oneVsOne" },
];

// Tailwind class strings for tournament status badge
const STATUS_BADGE: Record<string, string> = {
  upcoming: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  active: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  completed: "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

interface Player {
  id: string;
  userId: string;
  createdAt: string;
  user: {
    id: string;
    ttid: string;
    name: string;
    username: string;
    email: string;
    phone: string | null;
    proStatus: string;
    avatarUrl: string | null;
  };
}

export default function AdminTournaments() {
  const t = useT();
  const user = useAppStore((s) => s.user);
  const lang = useAppStore((s) => s.language);
  const { toast } = useToast();

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<string>("all");
  const [typeTab, setTypeTab] = useState<string>("all");
  const [search, setSearch] = useState("");

  // Dialog states
  const [editing, setEditing] = useState<Tournament | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [playersOpen, setPlayersOpen] = useState<Tournament | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Tournament | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Tournament | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/api/tournaments");
      setTournaments(res?.tournaments || []);
    } catch {
      setTournaments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const filtered = useMemo(() => {
    let list = tournaments;
    if (statusTab !== "all") list = list.filter((x) => x.status === statusTab);
    if (typeTab !== "all") list = list.filter((x) => x.type === typeTab);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (x) =>
          x.name.toLowerCase().includes(q) ||
          x.map.toLowerCase().includes(q) ||
          x.type.toLowerCase().includes(q)
      );
    }
    return list;
  }, [tournaments, statusTab, typeTab, search]);

  const handleAction = async (
    tournament: Tournament,
    action: "reveal" | "complete" | "cancel" | "duplicate"
  ) => {
    try {
      if (action === "duplicate") {
        const payload = {
          name: `${tournament.name} (copy)`,
          description: tournament.description,
          type: tournament.type,
          map: tournament.map,
          startDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          prizePool: tournament.prizePool,
          entryFee: tournament.entryFee,
          totalSlots: tournament.totalSlots,
          bannerUrl: tournament.bannerUrl,
          roomId: tournament.roomId,
          roomPassword: tournament.roomPassword,
          status: "upcoming",
        };
        await api.post("/api/tournaments", payload);
        toast({
          title: t("success"),
          description: `${tournament.name} (copy) created`,
        });
      } else {
        await api.post(`/api/tournaments/${tournament.id}/${action}`);
        toast({
          title: t("success"),
          description:
            action === "reveal"
              ? t("revealRoom")
              : action === "complete"
              ? t("markCompleted")
              : t("cancelTournament"),
        });
      }
      await fetchList();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/tournaments/${deleteTarget.id}`);
      toast({ title: t("success"), description: t("delete") });
      setDeleteTarget(null);
      await fetchList();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await api.post(`/api/tournaments/${cancelTarget.id}/cancel`);
      toast({ title: t("success"), description: t("cancelTournament") });
      setCancelTarget(null);
      await fetchList();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold md:text-2xl text-gray-900 dark:text-gray-100">
            {t("tournaments")}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
            {filtered.length} / {tournaments.length}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
        >
          <PlusIcon size={16} />
          {t("create")}
        </button>
      </div>

      {/* Filter tabs */}
      <div className="space-y-2">
        <FilterTabs
          tabs={STATUS_TABS}
          active={statusTab}
          onChange={setStatusTab}
          t={t}
        />
        <div className="flex flex-wrap items-center gap-2">
          <FilterTabs
            tabs={TYPE_TABS}
            active={typeTab}
            onChange={setTypeTab}
            t={t}
            compact
          />
          <div className="relative ml-auto w-full sm:w-64">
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
      </div>

      {/* List */}
      {loading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState Icon={GamepadIcon} message={t("noData")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tour) => (
            <TournamentCard
              key={tour.id}
              tournament={tour}
              lang={lang}
              onEdit={() => {
                setEditing(tour);
                setCreateOpen(true);
              }}
              onPlayers={() => setPlayersOpen(tour)}
              onReveal={() => handleAction(tour, "reveal")}
              onComplete={() => handleAction(tour, "complete")}
              onCancel={() => setCancelTarget(tour)}
              onDuplicate={() => handleAction(tour, "duplicate")}
              onDelete={() => setDeleteTarget(tour)}
              t={t}
            />
          ))}
        </div>
      )}

      {/* Create/Edit dialog */}
      <TournamentFormDialog
        open={createOpen}
        onOpenChange={(v) => {
          setCreateOpen(v);
          if (!v) setEditing(null);
        }}
        editing={editing}
        onSaved={async () => {
          setCreateOpen(false);
          setEditing(null);
          await fetchList();
        }}
      />

      {/* Players dialog */}
      <PlayersDialog
        tournament={playersOpen}
        onOpenChange={(v) => {
          if (!v) setPlayersOpen(null);
        }}
        onKicked={async () => {
          await fetchList();
          if (playersOpen) {
            setPlayersOpen({ ...playersOpen });
          }
        }}
      />

      {/* Cancel alert */}
      <AlertDialog open={!!cancelTarget} onOpenChange={(v) => !v && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("cancelTournament")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("confirmDelete")} {cancelTarget?.name}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancel}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {t("yes")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete alert */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("confirmDelete")} {deleteTarget?.name}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Silence unused warnings */}
      <span className="hidden">{user?.id}</span>
    </div>
  );
}

// ---------- Filter tabs ----------
function FilterTabs({
  tabs,
  active,
  onChange,
  t,
  compact,
}: {
  tabs: { id: string; labelKey: string }[];
  active: string;
  onChange: (id: string) => void;
  t: (k: string) => string;
  compact?: boolean;
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1">
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              compact ? "md:text-[11px]" : ""
            } ${
              isActive
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
            }`}
          >
            {t(tab.labelKey)}
          </button>
        );
      })}
    </div>
  );
}

// ---------- Tournament Card ----------
function TournamentCard({
  tournament,
  lang,
  onEdit,
  onPlayers,
  onReveal,
  onComplete,
  onCancel,
  onDuplicate,
  onDelete,
  t,
}: {
  tournament: Tournament;
  lang: string;
  onEdit: () => void;
  onPlayers: () => void;
  onReveal: () => void;
  onComplete: () => void;
  onCancel: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  t: (k: string) => string;
}) {
  const pct =
    tournament.totalSlots > 0
      ? Math.min(100, (tournament.filledSlots / tournament.totalSlots) * 100)
      : 0;
  const status = tournament.status;
  const statusBadge = STATUS_BADGE[status] || "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300";

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm transition hover:shadow-md">
      {/* Top row: name + type badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold text-gray-900 dark:text-gray-100">
            {tournament.name}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1">
              <MapPinIcon size={12} /> {tournament.map}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarIcon size={12} /> {fmtDateTime(tournament.startDate, lang)}
            </span>
          </div>
        </div>
        <span className="shrink-0 rounded-md bg-indigo-100 text-indigo-800 px-2 py-0.5 text-[10px] font-bold dark:bg-indigo-900/30 dark:text-indigo-400">
          {tournament.type}
        </span>
      </div>

      {/* Description */}
      {tournament.description ? (
        <p className="line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
          {tournament.description}
        </p>
      ) : null}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
          <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
            {t("prizePool")}
          </p>
          <p className="font-bold text-green-600 dark:text-green-400">{formatTaka(tournament.prizePool)}</p>
        </div>
        <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
          <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
            {t("entryFee")}
          </p>
          <p className="font-bold text-amber-600 dark:text-amber-400">{formatTaka(tournament.entryFee)}</p>
        </div>
      </div>

      {/* Slots */}
      <div>
        <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
          <span className="text-gray-500 dark:text-gray-400">{t("slots")}</span>
          <span className="text-gray-900 dark:text-gray-100">
            {tournament.filledSlots}/{tournament.totalSlots}
          </span>
        </div>
        <Progress value={pct} className="h-2" />
      </div>

      {/* Status + room */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${statusBadge}`}
        >
          <ClockIcon size={10} /> {t(status)}
        </span>
        {tournament.roomRevealed && (
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
            <CheckIcon size={10} /> Room
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="mt-1 flex flex-wrap items-center gap-1.5 border-t border-gray-200 dark:border-gray-800 pt-3">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <EditIcon size={14} /> {t("edit")}
        </button>
        <button
          type="button"
          onClick={onPlayers}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <UsersIcon size={14} /> {t("registeredPlayers")}
        </button>
        {status === "upcoming" && (
          <button
            type="button"
            onClick={onReveal}
            title={t("revealRoom")}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 transition-colors"
          >
            <RefreshIcon size={14} /> {t("revealRoom")}
          </button>
        )}
        {(status === "upcoming" || status === "active") && (
          <button
            type="button"
            onClick={onComplete}
            title={t("markCompleted")}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20 transition-colors"
          >
            <CheckIcon size={14} /> {t("completed")}
          </button>
        )}
        {status !== "cancelled" && status !== "completed" && (
          <button
            type="button"
            onClick={onCancel}
            title={t("cancelTournament")}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
          >
            <BanIcon size={14} /> {t("cancel")}
          </button>
        )}
        <button
          type="button"
          onClick={onDuplicate}
          title={t("duplicate")}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/20 transition-colors"
        >
          <FlagIcon size={14} /> {t("duplicate")}
        </button>
        <button
          type="button"
          onClick={onDelete}
          title={t("delete")}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
        >
          <TrashIcon size={14} />
        </button>
      </div>
    </div>
  );
}

// ---------- Tournament Form Dialog ----------
interface FormState {
  name: string;
  description: string;
  type: TournamentType;
  map: string;
  startDate: string;
  startTime: string;
  prizePool: string;
  entryFee: string;
  totalSlots: string;
  status: TournamentStatus;
  roomId: string;
  roomPassword: string;
  bannerUrl: string;
}

function emptyForm(): FormState {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return {
    name: "",
    description: "",
    type: "BR",
    map: "Bermuda",
    startDate: toDateInput(d.toISOString()),
    startTime: "20:00",
    prizePool: "1000",
    entryFee: "50",
    totalSlots: "48",
    status: "upcoming",
    roomId: "",
    roomPassword: "",
    bannerUrl: "",
  };
}

function formFromTournament(t: Tournament): FormState {
  return {
    name: t.name,
    description: t.description || "",
    type: t.type,
    map: t.map,
    startDate: toDateInput(t.startDate),
    startTime: toTimeInput(t.startDate),
    prizePool: String(t.prizePool),
    entryFee: String(t.entryFee),
    totalSlots: String(t.totalSlots),
    status: t.status,
    roomId: t.roomId || "",
    roomPassword: t.roomPassword || "",
    bannerUrl: t.bannerUrl || "",
  };
}

function TournamentFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Tournament | null;
  onSaved: () => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Reset on open
  useEffect(() => {
    if (open) {
      setForm(editing ? formFromTournament(editing) : emptyForm());
    }
  }, [open, editing]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((prev) => ({ ...prev, [k]: v }));
  };

  const submit = async () => {
    if (!form.name.trim() || !form.map.trim() || !form.totalSlots) {
      toast({ title: t("error"), description: "Name, map, slots required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        type: form.type,
        map: form.map.trim(),
        startDate: combineDateTime(form.startDate, form.startTime),
        prizePool: Number(form.prizePool) || 0,
        entryFee: Number(form.entryFee) || 0,
        totalSlots: Number(form.totalSlots) || 0,
        status: form.status,
        roomId: form.roomId.trim() || null,
        roomPassword: form.roomPassword.trim() || null,
        bannerUrl: form.bannerUrl.trim() || null,
      };
      if (editing) {
        await api.patch(`/api/tournaments/${editing.id}`, payload);
        toast({ title: t("success"), description: t("update") });
      } else {
        await api.post("/api/tournaments", payload);
        toast({ title: t("success"), description: t("create") });
      }
      onSaved();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("edit") : t("create")} · {t("tournaments")}
          </DialogTitle>
          <DialogDescription>{t("tournaments")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t("tournamentName")} className="md:col-span-2">
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="BD Pro League #1"
            />
          </Field>

          <Field label={t("description")} className="md:col-span-2">
            <Textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              placeholder="..."
            />
          </Field>

          <Field label={t("type")}>
            <Select value={form.type} onValueChange={(v) => set("type", v as TournamentType)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BR">{t("battleRoyale")}</SelectItem>
                <SelectItem value="CS">{t("clashSquad")}</SelectItem>
                <SelectItem value="LW">{t("loneWolf")}</SelectItem>
                <SelectItem value="1v1">{t("oneVsOne")}</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field label={t("map")}>
            <Input value={form.map} onChange={(e) => set("map", e.target.value)} />
          </Field>

          <Field label={t("startDate")}>
            <Input
              type="date"
              value={form.startDate}
              onChange={(e) => set("startDate", e.target.value)}
            />
          </Field>

          <Field label={t("startTime")}>
            <Input
              type="time"
              value={form.startTime}
              onChange={(e) => set("startTime", e.target.value)}
            />
          </Field>

          <Field label={t("prizePool")}>
            <Input
              type="number"
              value={form.prizePool}
              onChange={(e) => set("prizePool", e.target.value)}
            />
          </Field>

          <Field label={t("entryFee")}>
            <Input
              type="number"
              value={form.entryFee}
              onChange={(e) => set("entryFee", e.target.value)}
            />
          </Field>

          <Field label={t("totalSlots")}>
            <Input
              type="number"
              value={form.totalSlots}
              onChange={(e) => set("totalSlots", e.target.value)}
            />
          </Field>

          <Field label={t("status")}>
            <Select
              value={form.status}
              onValueChange={(v) => set("status", v as TournamentStatus)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upcoming">{t("upcoming")}</SelectItem>
                <SelectItem value="active">{t("active")}</SelectItem>
                <SelectItem value="completed">{t("completed")}</SelectItem>
                <SelectItem value="cancelled">{t("cancelled")}</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field label={t("roomId")}>
            <Input value={form.roomId} onChange={(e) => set("roomId", e.target.value)} />
          </Field>

          <Field label={t("roomPassword")}>
            <Input
              value={form.roomPassword}
              onChange={(e) => set("roomPassword", e.target.value)}
            />
          </Field>

          <Field label={t("imageUrl")} className="md:col-span-2">
            <Input
              value={form.bannerUrl}
              onChange={(e) => set("bannerUrl", e.target.value)}
              placeholder="https://..."
            />
          </Field>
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
            {saving ? t("loading") : editing ? t("update") : t("create")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Players dialog ----------
function PlayersDialog({
  tournament,
  onOpenChange,
  onKicked,
}: {
  tournament: Tournament | null;
  onOpenChange: (v: boolean) => void;
  onKicked: () => void;
}) {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const { toast } = useToast();
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);
  const [kickTarget, setKickTarget] = useState<Player | null>(null);

  const fetchPlayers = useCallback(async () => {
    if (!tournament) return;
    setLoading(true);
    try {
      const res: any = await api.get(`/api/tournaments/${tournament.id}/players`);
      setPlayers(res?.players || []);
    } catch {
      setPlayers([]);
    } finally {
      setLoading(false);
    }
  }, [tournament]);

  useEffect(() => {
    if (tournament) {
      fetchPlayers();
    } else {
      setPlayers([]);
    }
  }, [tournament, fetchPlayers]);

  const handleKick = async () => {
    if (!tournament || !kickTarget) return;
    try {
      await api.delete(
        `/api/tournaments/${tournament.id}/players/${kickTarget.userId}`
      );
      toast({ title: t("success"), description: `${t("kick")} · ${kickTarget.user.username}` });
      setKickTarget(null);
      await fetchPlayers();
      onKicked();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  return (
    <Dialog open={!!tournament} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {t("registeredPlayers")} · {tournament?.name}
          </DialogTitle>
          <DialogDescription>
            {tournament?.filledSlots ?? 0} / {tournament?.totalSlots ?? 0}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : players.length === 0 ? (
          <EmptyState Icon={UsersIcon} message={t("noPlayers")} />
        ) : (
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            {players.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-3"
              >
                <Avatar className="size-10">
                  {p.user.avatarUrl ? (
                    <AvatarImage src={p.user.avatarUrl} alt={p.user.name} />
                  ) : null}
                  <AvatarFallback className="bg-blue-600 text-white">
                    {(p.user.name || "?").slice(0, 1).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{p.user.name}</p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                    @{p.user.username} · {p.user.ttid}
                  </p>
                  <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
                    {fmtDateTime(p.createdAt, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setKickTarget(p)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
                >
                  <BanIcon size={14} /> {t("kick")}
                </button>
              </li>
            ))}
          </ul>
        )}

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors"
          >
            {t("close")}
          </button>
        </DialogFooter>
      </DialogContent>

      <AlertDialog
        open={!!kickTarget}
        onOpenChange={(v) => !v && setKickTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("kick")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("confirmDelete")} {kickTarget?.user.username}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleKick}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {t("kick")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

// ---------- Field wrapper ----------
function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label className="text-xs font-semibold">{label}</Label>
      {children}
    </div>
  );
}

// ---------- Empty state ----------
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
