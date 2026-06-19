"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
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
  EditIcon,
  TrashIcon,
  TicketIcon,
  CrownIcon,
} from "@/components/icons";
import type { RedeemCode } from "@/lib/types";
import { fmtDate, toDateInput } from "./_helpers";

// Tailwind class strings for redeem status pill
function statusOf(c: RedeemCode): { label: string; cls: string } {
  if (!c.active) return { label: "Inactive", cls: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300" };
  if (c.expiry && new Date(c.expiry) < new Date())
    return { label: "Expired", cls: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" };
  if (c.usageLimit > 0 && c.usedCount >= c.usageLimit)
    return { label: "Used Up", cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" };
  return { label: "Active", cls: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" };
}

export default function AdminRedeemCodes() {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const { toast } = useToast();

  const [codes, setCodes] = useState<RedeemCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<RedeemCode | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RedeemCode | null>(null);

  const fetchCodes = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/api/redeem-codes");
      setCodes(res?.codes || []);
    } catch {
      setCodes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCodes();
  }, [fetchCodes]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/redeem-codes/${deleteTarget.id}`);
      toast({ title: t("success"), description: t("delete") });
      setDeleteTarget(null);
      await fetchCodes();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold md:text-2xl text-gray-900 dark:text-gray-100">
            {t("redeemCodes")}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
            {codes.length} {t("redeemCodes")}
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
          <PlusIcon size={16} /> {t("create")}
        </button>
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-lg" />
          ))}
        </div>
      ) : codes.length === 0 ? (
        <EmptyState Icon={TicketIcon} message={t("noData")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {codes.map((c) => {
            const st = statusOf(c);
            const pct = c.usageLimit > 0 ? (c.usedCount / c.usageLimit) * 100 : 0;
            return (
              <div key={c.id} className="flex flex-col gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm transition hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-base font-bold text-gray-900 dark:text-gray-100">
                      {c.code}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      {t("reward")}:{" "}
                      <b className="text-green-600 dark:text-green-400">{formatTaka(c.reward)}</b>
                    </p>
                  </div>
                  {c.vipOnly && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                      <CrownIcon size={10} /> VIP
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
                    <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {t("usageLimit")}
                    </p>
                    <p className="font-bold text-gray-900 dark:text-gray-100">
                      {c.usageLimit > 0
                        ? `${c.usedCount}/${c.usageLimit}`
                        : t("unlimited")}
                    </p>
                    {c.usageLimit > 0 && (
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
                    <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {t("expiry")}
                    </p>
                    <p className="font-bold text-gray-900 dark:text-gray-100">
                      {c.expiry ? fmtDate(c.expiry, lang) : t("permanent")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-800 pt-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cls}`}
                  >
                    {st.label}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        setCreateOpen(true);
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                    >
                      <EditIcon size={14} /> {t("edit")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Form dialog */}
      <RedeemFormDialog
        open={createOpen}
        onOpenChange={(v) => {
          setCreateOpen(v);
          if (!v) setEditing(null);
        }}
        editing={editing}
        onSaved={async () => {
          setCreateOpen(false);
          setEditing(null);
          await fetchCodes();
        }}
      />

      {/* Delete alert */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("confirmDelete")} {deleteTarget?.code}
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
    </div>
  );
}

interface FormState {
  code: string;
  reward: string;
  usageLimit: string;
  expiry: string;
  active: boolean;
  vipOnly: boolean;
}

function emptyForm(): FormState {
  return {
    code: "",
    reward: "100",
    usageLimit: "0",
    expiry: "",
    active: true,
    vipOnly: false,
  };
}

function formFromCode(c: RedeemCode): FormState {
  return {
    code: c.code,
    reward: String(c.reward),
    usageLimit: String(c.usageLimit),
    expiry: toDateInput(c.expiry),
    active: c.active,
    vipOnly: c.vipOnly,
  };
}

function RedeemFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: RedeemCode | null;
  onSaved: () => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm(editing ? formFromCode(editing) : emptyForm());
  }, [open, editing]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!form.code.trim() || !form.reward) {
      toast({ title: t("error"), description: "Code & reward required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        reward: Number(form.reward) || 0,
        usageLimit: Number(form.usageLimit) || 0,
        expiry: form.expiry ? new Date(form.expiry).toISOString() : null,
        active: form.active,
        vipOnly: form.vipOnly,
      };
      if (editing) {
        await api.patch(`/api/redeem-codes/${editing.id}`, payload);
        toast({ title: t("success"), description: t("update") });
      } else {
        await api.post("/api/redeem-codes", payload);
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("edit") : t("create")} · {t("redeemCodes")}
          </DialogTitle>
          <DialogDescription>{t("redeemCodes")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Code</Label>
            <Input
              value={form.code}
              onChange={(e) => set("code", e.target.value.toUpperCase())}
              placeholder="WELCOME100"
              className="font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("reward")} (৳)</Label>
              <Input
                type="number"
                value={form.reward}
                onChange={(e) => set("reward", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("usageLimit")} (0 = unlimited)</Label>
              <Input
                type="number"
                value={form.usageLimit}
                onChange={(e) => set("usageLimit", e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("expiry")}</Label>
            <Input
              type="date"
              value={form.expiry}
              onChange={(e) => set("expiry", e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg bg-gray-100 dark:bg-gray-800 p-3">
            <Label className="text-xs font-semibold">{t("vipOnly")}</Label>
            <Switch checked={form.vipOnly} onCheckedChange={(v) => set("vipOnly", v)} />
          </div>
          <div className="flex items-center justify-between rounded-lg bg-gray-100 dark:bg-gray-800 p-3">
            <Label className="text-xs font-semibold">{t("active")}</Label>
            <Switch checked={form.active} onCheckedChange={(v) => set("active", v)} />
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
            {saving ? t("loading") : editing ? t("update") : t("create")}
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
