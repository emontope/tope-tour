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
import { fmtDate, toDateInput, NAVY, GREEN, AMBER, RED } from "./_helpers";

function statusOf(c: RedeemCode): { label: string; color: string } {
  if (!c.active) return { label: "Inactive", color: "#9CA3AF" };
  if (c.expiry && new Date(c.expiry) < new Date())
    return { label: "Expired", color: RED };
  if (c.usageLimit > 0 && c.usedCount >= c.usageLimit)
    return { label: "Used Up", color: AMBER };
  return { label: "Active", color: GREEN };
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
          <h2 className="text-xl font-bold md:text-2xl" style={{ color: NAVY }}>
            {t("redeemCodes")}
          </h2>
          <p className="text-xs text-[var(--theme-subtext)] md:text-sm">
            {codes.length} {t("redeemCodes")}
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
        <EmptyState Icon={TicketIcon} message={t("noData")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {codes.map((c) => {
            const st = statusOf(c);
            const pct = c.usageLimit > 0 ? (c.usedCount / c.usageLimit) * 100 : 0;
            return (
              <div key={c.id} className="glass hover-lift flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate font-mono text-base font-bold"
                      style={{ color: NAVY }}
                    >
                      {c.code}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--theme-subtext)]">
                      {t("reward")}:{" "}
                      <b className="text-green-600">{formatTaka(c.reward)}</b>
                    </p>
                  </div>
                  {c.vipOnly && (
                    <Badge variant="outline" className="border-transparent text-white" style={{ background: "#D4A017" }}>
                      <CrownIcon size={10} /> VIP
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-black/5 p-2 dark:bg-white/10">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--theme-subtext)]">
                      {t("usageLimit")}
                    </p>
                    <p className="font-bold" style={{ color: NAVY }}>
                      {c.usageLimit > 0
                        ? `${c.usedCount}/${c.usageLimit}`
                        : t("unlimited")}
                    </p>
                    {c.usageLimit > 0 && (
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: NAVY }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="rounded-lg bg-black/5 p-2 dark:bg-white/10">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--theme-subtext)]">
                      {t("expiry")}
                    </p>
                    <p className="font-bold" style={{ color: NAVY }}>
                      {c.expiry ? fmtDate(c.expiry, lang) : t("permanent")}
                    </p>
                  </div>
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
      <DialogContent className="glass-strong max-w-md">
        <DialogHeader>
          <DialogTitle style={{ color: NAVY }}>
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
          <div className="flex items-center justify-between rounded-lg bg-black/5 p-3 dark:bg-white/10">
            <Label className="text-xs font-semibold">{t("vipOnly")}</Label>
            <Switch checked={form.vipOnly} onCheckedChange={(v) => set("vipOnly", v)} />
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
