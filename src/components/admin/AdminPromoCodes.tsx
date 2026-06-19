"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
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
import { fmtDate, toDateInput, NAVY, GREEN, AMBER } from "./_helpers";

function statusOf(p: PromoCode): { label: string; color: string } {
  if (!p.active) return { label: "Inactive", color: "#9CA3AF" };
  const now = new Date();
  if (new Date(p.validTo) < now) return { label: "Expired", color: "#DC2626" };
  if (new Date(p.validFrom) > now) return { label: "Scheduled", color: AMBER };
  if (p.usageLimit > 0 && p.usedCount >= p.usageLimit) return { label: "Used Up", color: AMBER };
  return { label: "Active", color: GREEN };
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
          <h2 className="text-xl font-bold md:text-2xl" style={{ color: NAVY }}>
            {t("promoCodes")}
          </h2>
          <p className="text-xs text-[var(--theme-subtext)] md:text-sm">
            {codes.length} {t("promoCodes")}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setCreateOpen(true);
          }}
          className="btn-glow gap-2 text-white"
          style={{ background: NAVY }}
        >
          <PlusIcon size={16} /> {t("create")}
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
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
              <div key={c.id} className="glass hover-lift flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-base font-bold" style={{ color: NAVY }}>
                      {c.code}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--theme-subtext)]">
                      {c.discountType === "percentage"
                        ? `${c.amount}% off`
                        : `+${formatTaka(c.amount)} ${t("bonus")}`}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="border-transparent text-white"
                    style={{ background: c.discountType === "percentage" ? "#7C3AED" : GREEN }}
                  >
                    {c.discountType === "percentage" ? "%" : "৳"}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-black/5 p-2 dark:bg-white/10">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--theme-subtext)]">
                      {t("validFrom")}
                    </p>
                    <p className="font-bold" style={{ color: NAVY }}>
                      {fmtDate(c.validFrom, lang)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-black/5 p-2 dark:bg-white/10">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--theme-subtext)]">
                      {t("validTo")}
                    </p>
                    <p className="font-bold" style={{ color: NAVY }}>
                      {fmtDate(c.validTo, lang)}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-[var(--theme-subtext)]">{t("usedCount")}</span>
                    <span style={{ color: NAVY }} className="font-semibold">
                      {c.usageLimit > 0 ? `${c.usedCount}/${c.usageLimit}` : `${c.usedCount} / ${t("unlimited")}`}
                    </span>
                  </div>
                  {c.usageLimit > 0 && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: NAVY }} />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-black/5 pt-3 dark:border-white/10">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ background: st.color }}
                  >
                    {st.label}
                  </span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 gap-1 px-2"
                      onClick={() => {
                        setEditing(c);
                        setCreateOpen(true);
                      }}
                    >
                      <EditIcon size={14} /> {t("edit")}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 gap-1 px-2 text-red-600"
                      onClick={() => setDeleteTarget(c)}
                    >
                      <TrashIcon size={14} />
                    </Button>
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
        <AlertDialogContent className="glass-strong">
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
      <DialogContent className="glass-strong max-w-md">
        <DialogHeader>
          <DialogTitle style={{ color: NAVY }}>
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
          <div className="flex items-center justify-between rounded-lg bg-black/5 p-3 dark:bg-white/10">
            <Label className="text-xs font-semibold">{t("active")}</Label>
            <Switch checked={form.active} onCheckedChange={(v) => set("active", v)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button disabled={saving} onClick={submit} style={{ background: NAVY }} className="text-white">
            {saving ? t("loading") : editing ? t("update") : t("create")}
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
