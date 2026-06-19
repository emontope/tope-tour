"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  MegaphoneIcon,
} from "@/components/icons";
import type { Banner } from "@/lib/types";
import { fmtDate, toDatetimeLocal, NAVY, GREEN } from "./_helpers";

export default function AdminBanners() {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const { toast } = useToast();

  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Banner | null>(null);

  // Announcement editor state
  const [announcement, setAnnouncement] = useState("");
  const [announcementActive, setAnnouncementActive] = useState(false);
  const [announcementSaving, setAnnouncementSaving] = useState(false);

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/api/banners");
      setBanners(res?.banners || []);
    } catch {
      setBanners([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const res: any = await api.get("/api/settings");
      if (res) {
        setAnnouncement(res.announcement || "");
        setAnnouncementActive(!!res.announcementActive);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchBanners();
    fetchSettings();
  }, [fetchBanners, fetchSettings]);

  const handleToggleActive = async (b: Banner) => {
    try {
      await api.patch(`/api/banners/${b.id}`, { active: !b.active });
      toast({ title: t("success"), description: t("update") });
      await fetchBanners();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/banners/${deleteTarget.id}`);
      toast({ title: t("success"), description: t("delete") });
      setDeleteTarget(null);
      await fetchBanners();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    }
  };

  const saveAnnouncement = async () => {
    setAnnouncementSaving(true);
    try {
      await api.patch("/api/settings", {
        announcement: announcement.trim(),
        announcementActive,
      });
      toast({ title: t("success"), description: t("settingsSaved") });
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    } finally {
      setAnnouncementSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold md:text-2xl" style={{ color: NAVY }}>
            {t("banners")}
          </h2>
          <p className="text-xs text-[var(--theme-subtext)] md:text-sm">
            {banners.length} {t("banners")}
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
          <PlusIcon size={16} /> {t("addBanner")}
        </Button>
      </div>

      {/* Announcement editor */}
      <div className="glass space-y-3 p-4 md:p-5">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[var(--theme-subtext)]">
            <MegaphoneIcon size={16} /> {t("announcement")}
          </h3>
          <div className="flex items-center gap-2">
            <Label className="text-xs font-semibold">{t("active")}</Label>
            <Switch
              checked={announcementActive}
              onCheckedChange={setAnnouncementActive}
            />
          </div>
        </div>
        <Input
          value={announcement}
          onChange={(e) => setAnnouncement(e.target.value)}
          placeholder={t("announcement")}
        />
        <Button
          disabled={announcementSaving}
          onClick={saveAnnouncement}
          style={{ background: NAVY }}
          className="text-white"
        >
          {announcementSaving ? t("loading") : t("save")}
        </Button>
      </div>

      {/* Banner grid */}
      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-2xl" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <EmptyState Icon={MegaphoneIcon} message={t("noData")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {banners.map((b) => (
            <div key={b.id} className="glass hover-lift flex flex-col gap-3 overflow-hidden p-3">
              <div className="relative aspect-video overflow-hidden rounded-xl bg-black/5 dark:bg-white/5">
                <img
                  src={b.imageUrl}
                  alt={b.title || "Banner"}
                  className="h-full w-full object-cover"
                />
                <div className="absolute right-2 top-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ background: b.active ? GREEN : "#9CA3AF" }}
                  >
                    {b.active ? t("active") : "Inactive"}
                  </span>
                </div>
              </div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold" style={{ color: NAVY }}>
                    {b.title || "Untitled"}
                  </p>
                  <p className="text-[10px] text-[var(--theme-subtext)]">
                    {b.scheduleFrom
                      ? `${fmtDate(b.scheduleFrom, lang)} → ${
                          b.scheduleTo ? fmtDate(b.scheduleTo, lang) : "∞"
                        }`
                      : t("permanent")}
                  </p>
                  <p className="text-[10px] text-[var(--theme-subtext)]">
                    {t("order")}: <b style={{ color: NAVY }}>{b.order}</b>
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-black/5 pt-3 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <Label className="text-xs">{t("active")}</Label>
                  <Switch
                    checked={b.active}
                    onCheckedChange={() => handleToggleActive(b)}
                  />
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1 px-2"
                    onClick={() => {
                      setEditing(b);
                      setCreateOpen(true);
                    }}
                  >
                    <EditIcon size={14} /> {t("edit")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1 px-2 text-red-600"
                    onClick={() => setDeleteTarget(b)}
                  >
                    <TrashIcon size={14} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <BannerFormDialog
        open={createOpen}
        onOpenChange={(v) => {
          setCreateOpen(v);
          if (!v) setEditing(null);
        }}
        editing={editing}
        onSaved={async () => {
          setCreateOpen(false);
          setEditing(null);
          await fetchBanners();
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
              {t("confirmDelete")} {deleteTarget?.title || "banner"}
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
  title: string;
  imageUrl: string;
  linkUrl: string;
  scheduleFrom: string;
  scheduleTo: string;
  active: boolean;
  order: string;
}

function emptyForm(): FormState {
  return {
    title: "",
    imageUrl: "",
    linkUrl: "",
    scheduleFrom: "",
    scheduleTo: "",
    active: true,
    order: "0",
  };
}

function formFromBanner(b: Banner): FormState {
  return {
    title: b.title || "",
    imageUrl: b.imageUrl,
    linkUrl: b.linkUrl || "",
    scheduleFrom: toDatetimeLocal(b.scheduleFrom),
    scheduleTo: toDatetimeLocal(b.scheduleTo),
    active: b.active,
    order: String(b.order),
  };
}

function BannerFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Banner | null;
  onSaved: () => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm(editing ? formFromBanner(editing) : emptyForm());
  }, [open, editing]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!form.imageUrl.trim()) {
      toast({ title: t("error"), description: `${t("imageUrl")} required`, variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim() || null,
        imageUrl: form.imageUrl.trim(),
        linkUrl: form.linkUrl.trim() || null,
        scheduleFrom: form.scheduleFrom ? new Date(form.scheduleFrom).toISOString() : null,
        scheduleTo: form.scheduleTo ? new Date(form.scheduleTo).toISOString() : null,
        active: form.active,
        order: Number(form.order) || 0,
      };
      if (editing) {
        await api.patch(`/api/banners/${editing.id}`, payload);
        toast({ title: t("success"), description: t("update") });
      } else {
        await api.post("/api/banners", payload);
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
      <DialogContent className="glass-strong max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle style={{ color: NAVY }}>
            {editing ? t("edit") : t("addBanner")}
          </DialogTitle>
          <DialogDescription>{t("banners")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("imageUrl")}</Label>
            <Input
              value={form.imageUrl}
              onChange={(e) => set("imageUrl", e.target.value)}
              placeholder="https://..."
            />
          </div>

          {form.imageUrl.trim() ? (
            <div className="relative aspect-video overflow-hidden rounded-xl bg-black/5 dark:bg-white/5">
              <img
                src={form.imageUrl}
                alt="Preview"
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("tournamentName")}</Label>
            <Input
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Title"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Link URL (optional)</Label>
            <Input
              value={form.linkUrl}
              onChange={(e) => set("linkUrl", e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("validFrom")}</Label>
              <Input
                type="datetime-local"
                value={form.scheduleFrom}
                onChange={(e) => set("scheduleFrom", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("validTo")}</Label>
              <Input
                type="datetime-local"
                value={form.scheduleTo}
                onChange={(e) => set("scheduleTo", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("order")}</Label>
              <Input
                type="number"
                value={form.order}
                onChange={(e) => set("order", e.target.value)}
              />
            </div>
            <div className="flex items-end justify-between rounded-lg bg-black/5 p-3 dark:bg-white/10">
              <Label className="text-xs font-semibold">{t("active")}</Label>
              <Switch checked={form.active} onCheckedChange={(v) => set("active", v)} />
            </div>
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
