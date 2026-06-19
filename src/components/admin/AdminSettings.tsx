"use client";

import { useCallback, useEffect, useState } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { LockIcon, SettingsIcon } from "@/components/icons";

interface FormState {
  bkashNumber: string;
  nagadNumber: string;
  telegramUrl: string;
  facebookUrl: string;
  minDeposit: string;
  minWithdraw: string;
  proPrice: string;
  maxPrice: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  announcement: string;
  announcementActive: boolean;
}

const empty: FormState = {
  bkashNumber: "",
  nagadNumber: "",
  telegramUrl: "",
  facebookUrl: "",
  minDeposit: "20",
  minWithdraw: "50",
  proPrice: "500",
  maxPrice: "1000",
  maintenanceMode: false,
  maintenanceMessage: "",
  announcement: "",
  announcementActive: false,
};

export default function AdminSettings() {
  const t = useT();
  const user = useAppStore((s) => s.user);
  const { toast } = useToast();

  const [form, setForm] = useState<FormState>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const canEdit = user?.role === "superadmin";

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/api/settings");
      setForm({
        bkashNumber: res?.bkashNumber || "",
        nagadNumber: res?.nagadNumber || "",
        telegramUrl: res?.telegramUrl || "",
        facebookUrl: res?.facebookUrl || "",
        minDeposit: String(res?.minDeposit ?? 20),
        minWithdraw: String(res?.minWithdraw ?? 50),
        proPrice: String(res?.proPrice ?? 500),
        maxPrice: String(res?.maxPrice ?? 1000),
        maintenanceMode: !!res?.maintenanceMode,
        maintenanceMessage: res?.maintenanceMessage || "",
        announcement: res?.announcement || "",
        announcementActive: !!res?.announcementActive,
      });
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!canEdit) return;
    setSaving(true);
    try {
      await api.patch("/api/settings", {
        bkashNumber: form.bkashNumber.trim(),
        nagadNumber: form.nagadNumber.trim(),
        telegramUrl: form.telegramUrl.trim(),
        facebookUrl: form.facebookUrl.trim(),
        minDeposit: Number(form.minDeposit) || 0,
        minWithdraw: Number(form.minWithdraw) || 0,
        proPrice: Number(form.proPrice) || 0,
        maxPrice: Number(form.maxPrice) || 0,
        maintenanceMode: form.maintenanceMode,
        maintenanceMessage: form.maintenanceMessage.trim(),
        announcement: form.announcement.trim(),
        announcementActive: form.announcementActive,
      });
      toast({ title: t("success"), description: t("settingsSaved") });
      await fetchSettings();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-44 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold md:text-2xl text-gray-900 dark:text-gray-100">
          {t("settings")}
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
          {canEdit
            ? t("superadmin") + " · " + (user?.username || "")
            : t("moderator") + " / Admin — read-only"}
        </p>
      </div>

      {!canEdit && (
        <div className="flex items-center gap-2 border-l-4 border-amber-500 rounded-r-lg bg-amber-50 dark:bg-amber-900/20 p-3 text-xs">
          <LockIcon size={16} className="text-amber-600 dark:text-amber-400" />
          <span className="text-amber-700 dark:text-amber-400">
            Only superadmin can edit settings. Your role: <b>{user?.role}</b>
          </span>
        </div>
      )}

      {/* Payment settings */}
      <Section title={t("bkashNumber") + " / " + t("nagadNumber")}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t("bkashNumber")}>
            <Input
              value={form.bkashNumber}
              onChange={(e) => set("bkashNumber", e.target.value)}
              disabled={!canEdit}
              placeholder="01812345678"
            />
          </Field>
          <Field label={t("nagadNumber")}>
            <Input
              value={form.nagadNumber}
              onChange={(e) => set("nagadNumber", e.target.value)}
              disabled={!canEdit}
              placeholder="01987654321"
            />
          </Field>
        </div>
      </Section>

      {/* App control */}
      <Section title="App Control">
        <div className="space-y-3">
          <ToggleField
            label={t("maintenanceMode")}
            checked={form.maintenanceMode}
            onCheckedChange={(v) => set("maintenanceMode", v)}
            disabled={!canEdit}
          />
          <Field label={t("maintenanceMessage")}>
            <Textarea
              value={form.maintenanceMessage}
              onChange={(e) => set("maintenanceMessage", e.target.value)}
              disabled={!canEdit}
              rows={2}
              placeholder={t("maintenanceDesc")}
            />
          </Field>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label={t("minDeposit") + " (৳)"}>
              <Input
                type="number"
                value={form.minDeposit}
                onChange={(e) => set("minDeposit", e.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label={t("minWithdraw") + " (৳)"}>
              <Input
                type="number"
                value={form.minWithdraw}
                onChange={(e) => set("minWithdraw", e.target.value)}
                disabled={!canEdit}
              />
            </Field>
          </div>
        </div>
      </Section>

      {/* Subscription Pricing */}
      <Section title={t("subscriptionPricing")}>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {t("subscriptionPricingDesc")}
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t("pro") + " — " + t("price") + " (৳)"}>
            <Input
              type="number"
              value={form.proPrice}
              onChange={(e) => set("proPrice", e.target.value)}
              disabled={!canEdit}
              placeholder="500"
            />
          </Field>
          <Field label={t("max") + " — " + t("price") + " (৳)"}>
            <Input
              type="number"
              value={form.maxPrice}
              onChange={(e) => set("maxPrice", e.target.value)}
              disabled={!canEdit}
              placeholder="1000"
            />
          </Field>
        </div>
      </Section>

      {/* Social links */}
      <Section title="Social Links">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t("telegramUrl")}>
            <Input
              value={form.telegramUrl}
              onChange={(e) => set("telegramUrl", e.target.value)}
              disabled={!canEdit}
              placeholder="https://t.me/..."
            />
          </Field>
          <Field label={t("facebookUrl")}>
            <Input
              value={form.facebookUrl}
              onChange={(e) => set("facebookUrl", e.target.value)}
              disabled={!canEdit}
              placeholder="https://fb.com/..."
            />
          </Field>
        </div>
      </Section>

      {/* Announcement */}
      <Section title={t("announcement")}>
        <div className="space-y-3">
          <ToggleField
            label={t("active")}
            checked={form.announcementActive}
            onCheckedChange={(v) => set("announcementActive", v)}
            disabled={!canEdit}
          />
          <Field label={t("announcement")}>
            <Textarea
              value={form.announcement}
              onChange={(e) => set("announcement", e.target.value)}
              disabled={!canEdit}
              rows={2}
              placeholder={t("announcement")}
            />
          </Field>
        </div>
      </Section>

      {/* Save */}
      {canEdit && (
        <div className="sticky bottom-4 z-10">
          <button
            type="button"
            disabled={saving}
            onClick={submit}
            className="inline-flex w-full items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-lg transition-colors disabled:opacity-50"
          >
            <SettingsIcon size={16} />
            {saving ? t("loading") : t("saveSettings")}
          </button>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm md:p-5">
      <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold">{label}</Label>
      {children}
    </div>
  );
}

function ToggleField({
  label,
  checked,
  onCheckedChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-gray-100 dark:bg-gray-800 p-3">
      <Label className="text-xs font-semibold">{label}</Label>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
    </div>
  );
}
