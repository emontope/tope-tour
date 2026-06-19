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
  EditIcon,
  TrashIcon,
  TagIcon,
} from "@/components/icons";
import type { PromoCode } from "@/lib/types";
import { fmtDate, toDateInput } from "./_helpers";

// Tailwind class strings for promo status pill
function statusOf(p: PromoCode): { label: string; cls: string } {
  if (!p.active) return { label: "Inactive", cls: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300" };
  const now = new Date();
  if (new Date(p.validTo) < now) return { label: "Expired", cls: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" };
  if (new Date(p.validFrom) > now) return { label: "Scheduled", cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" };
  if (p.usageLimit > 0 && p.usedCount >= p.usageLimit) return { label: "Used Up", cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" };
  return { label: "Active", cls: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" };
}

export default function AdminPromoCodes() {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const { toast } = useToast();
  const [codes, setCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PromoCode | null>(null);

  const fetchCodes = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/api/promo-codes");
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
      await api.delete(`/api/promo-codes/${deleteTarget.id}`);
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
            {t("promoCodes")}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
            {codes.length} {t("promoCodes")}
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
        <EmptyState Icon={TagIcon} message={t("noData")} />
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
                      {c.discountType === "percentage"
                        ? `${c.amount}% off`
                        : `+${formatTaka(c.amount)} ${t("bonus")}`}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      c.discountType === "percentage"
                        ? "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
                        : "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                    }`}
                  >
                    {c.discountType === "percentage" ? "%" : "৳"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
                    <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {t("validFrom")}
                    </p>
                    <p className="font-bold text-gray-900 dark:text-gray-100">
                      {fmtDate(c.validFrom, lang)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
                    <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {t("validTo")}
                    </p>
                    <p className="font-bold text-gray-900 dark:text-gray-100">
                      {fmtDate(c.validTo, lang)}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-gray-500 dark:text-gray-400">{t("usedCount")}</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {c.usageLimit > 0 ? `${c.usedCount}/${c.usageLimit}` : `${c.usedCount} / ${t("unlimited")}`}
                    </span>
                  </div>
                  {c.usageLimit > 0 && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }} />
                    </div>
                  )}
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

      <PromoFormDialog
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
  discountType: "fixed" | "percentage";
  amount: string;
  validFrom: string;
  validTo: string;
  usageLimit: string;
  active: boolean;
}

function emptyForm(): FormState {
  const now = new Date();
  const future = new Date();
  future.setDate(future.getDate() + 30);
  return {
    code: "",
    discountType: "fixed",
    amount: "50",
    validFrom: toDateInput(now.toISOString()),
    validTo: toDateInput(future.toISOString()),
    usageLimit: "0",
    active: true,
  };
}

function formFromCode(p: PromoCode): FormState {
  return {
    code: p.code,
    discountType: p.discountType,
    amount: String(p.amount),
    validFrom: toDateInput(p.validFrom),
    validTo: toDateInput(p.validTo),
    usageLimit: String(p.usageLimit),
    active: p.active,
  };
}

function PromoFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: PromoCode | null;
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
    if (!form.code.trim() || !form.amount || !form.validFrom || !form.validTo) {
      toast({ title: t("error"), description: "All fields required", variant: "destructive" });
      return;
    }
    if (new Date(form.validFrom) > new Date(form.validTo)) {
      toast({ title: t("error"), description: "validFrom > validTo", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        discountType: form.discountType,
        amount: Number(form.amount) || 0,
        validFrom: new Date(form.validFrom).toISOString(),
        validTo: new Date(form.validTo).toISOString(),
        usageLimit: Number(form.usageLimit) || 0,
        active: form.active,
      };
      if (editing) {
        await api.patch(`/api/promo-codes/${editing.id}`, payload);
        toast({ title: t("success"), description: t("update") });
      } else {
        await api.post("/api/promo-codes", payload);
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
            {editing ? t("edit") : t("create")} · {t("promoCodes")}
          </DialogTitle>
          <DialogDescription>{t("promoCodes")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Code</Label>
            <Input
              value={form.code}
              onChange={(e) => set("code", e.target.value.toUpperCase())}
              placeholder="SUMMER50"
              className="font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("discountType")}</Label>
              <Select
                value={form.discountType}
                onValueChange={(v) => set("discountType", v as "fixed" | "percentage")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">{t("fixed")} (৳)</SelectItem>
                  <SelectItem value="percentage">{t("percentage")} (%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("amount")}</Label>
              <Input
                type="number"
                value={form.amount}
                onChange={(e) => set("amount", e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("validFrom")}</Label>
              <Input
                type="date"
                value={form.validFrom}
                onChange={(e) => set("validFrom", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("validTo")}</Label>
              <Input
                type="date"
                value={form.validTo}
                onChange={(e) => set("validTo", e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("usageLimit")} (0 = unlimited)</Label>
            <Input
              type="number"
              value={form.usageLimit}
              onChange={(e) => set("usageLimit", e.target.value)}
            />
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
