"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka, formatUSD } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  MapPinIcon,
  CalendarIcon,
  ClockIcon,
  CrownIcon,
  UsersIcon,
  LockIcon,
  RefreshIcon,
  ArrowRightIcon,
} from "@/components/icons";
import type { Banner, Tournament, TournamentType } from "@/lib/types";
import { useSocket } from "@/hooks/use-socket";
import RoomAccessModal from "./RoomAccessModal";

// Conversion: 1 USD = 110 BDT (rounded). Display only.
const TAKA_PER_USD = 110;
function takaToUSD(taka: number): number {
  return taka / TAKA_PER_USD;
}

function fmtAmount(taka: number, showUSD: boolean) {
  return showUSD ? formatUSD(takaToUSD(taka)) : formatTaka(taka);
}

function fmtDate(iso: string, lang: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function fmtTime(iso: string, lang: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

const TYPE_LABELS: Record<TournamentType, string> = {
  BR: "battleRoyale",
  CS: "clashSquad",
  LW: "loneWolf",
  "1v1": "oneVsOne",
};

export default function HomeScreen() {
  const t = useT();
  const { toast } = useToast();
  const user = useAppStore((s) => s.user);
  const showUSD = useAppStore((s) => s.showUSD);
  const setPlayerTab = useAppStore((s) => s.setPlayerTab);
  const updateBalance = useAppStore((s) => s.updateBalance);

  const [banners, setBanners] = useState<Banner[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeType, setActiveType] = useState<TournamentType | "ALL">("ALL");
  const [bannerIdx, setBannerIdx] = useState(0);
  const [joining, setJoining] = useState<Tournament | null>(null);
  const [joinLoading, setJoinLoading] = useState(false);
  const [roomAccess, setRoomAccess] = useState<Tournament | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, tRes] = await Promise.all([
        api.get("/api/banners").catch(() => ({ banners: [] })),
        api.get("/api/tournaments").catch(() => ({ tournaments: [] })),
      ]);
      setBanners((bRes as any)?.banners || []);
      setTournaments((tRes as any)?.tournaments || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Real-time: refetch when a new tournament is created
  useSocket({
    onTournamentCreated: () => {
      fetchData();
      toast({ title: t("success"), description: t("newTournament") });
    },
  });

  // Banner auto-rotate
  useEffect(() => {
    if (banners.length <= 1) return;
    const id = setInterval(() => {
      setBannerIdx((i) => (i + 1) % banners.length);
    }, 5000);
    return () => clearInterval(id);
  }, [banners.length]);

  const filtered = useMemo(() => {
    if (activeType === "ALL") return tournaments;
    return tournaments.filter((t) => t.type === activeType);
  }, [tournaments, activeType]);

  const handleJoin = async () => {
    if (!joining) return;
    setJoinLoading(true);
    try {
      const res: any = await api.post(`/api/tournaments/${joining.id}/join`);
      toast({
        title: t("success"),
        description: `${t("join")} — ${joining.name}`,
      });
      if (typeof res?.balance === "number") updateBalance(res.balance);
      await fetchData();
    } catch (err: any) {
      toast({
        title: t("error"),
        description: err?.message || "Failed to join",
        variant: "destructive",
      });
    } finally {
      setJoinLoading(false);
      setJoining(null);
    }
  };

  return (
    <div className="px-4 pb-28 pt-4">
      {/* Top row: balance mini-card */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight" style={{ color: "var(--theme-text)" }}>
            {t("home")}
          </h1>
          <p className="text-xs text-[var(--theme-subtext)]">
            {t("welcomeBack")}, {user?.name?.split(" ")[0] || "Player"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPlayerTab("wallet")}
          className="glass hover-lift flex items-center gap-2 rounded-2xl px-3 py-2"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "var(--theme-primary)" }}>
            <WalletMiniIcon />
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase text-[var(--theme-subtext)]">
              {t("balance")}
            </div>
            <div className="text-sm font-bold text-[var(--theme-text)]">
              {fmtAmount(user?.balance ?? 0, showUSD)}
            </div>
          </div>
        </button>
      </div>

      {/* Banner carousel */}
      <div className="mb-5">
        {loading ? (
          <Skeleton className="h-32 w-full rounded-2xl" />
        ) : banners.length > 0 ? (
          <div className="relative h-36 overflow-hidden rounded-2xl shadow-lg">
            <AnimatePresence mode="wait">
              <motion.div
                key={banners[bannerIdx]?.id || 0}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0"
              >
                <img
                  src={banners[bannerIdx].imageUrl}
                  alt={banners[bannerIdx].title || "Banner"}
                  className="h-full w-full object-cover"
                />
                {banners[bannerIdx].title && (
                  <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 to-transparent p-3">
                    <span className="text-sm font-bold text-white">
                      {banners[bannerIdx].title}
                    </span>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
            {banners.length > 1 && (
              <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
                {banners.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      i === bannerIdx ? "w-5 bg-white" : "w-1.5 bg-white/50"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="glass flex h-32 items-center justify-center rounded-2xl">
            <span className="text-sm text-[var(--theme-subtext)]">
              No announcements
            </span>
          </div>
        )}
      </div>

      {/* Match type tabs */}
      <div className="mb-4 -mx-4 overflow-x-auto px-4 tt-scroll">
        <div className="flex gap-2 pb-1">
          {(["ALL", "BR", "CS", "LW", "1v1"] as const).map((type) => {
            const isActive = activeType === type;
            const label = type === "ALL" ? t("all") : t(TYPE_LABELS[type as TournamentType]);
            return (
              <button
                key={type}
                type="button"
                onClick={() => setActiveType(type)}
                className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wide transition-all ${
                  isActive ? "text-white shadow-md" : "glass text-[var(--theme-subtext)]"
                }`}
                style={isActive ? { background: "var(--theme-primary)" } : undefined}
              >
                {label}
                {isActive && (
                  <motion.span
                    layoutId="type-underline"
                    className="absolute -bottom-1 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-[#00518E]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tournaments list */}
      <div className="space-y-3">
        {loading ? (
          [0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))
        ) : filtered.length === 0 ? (
          <div className="glass flex h-44 flex-col items-center justify-center gap-2 rounded-2xl">
            <span className="text-4xl opacity-30">🎮</span>
            <span className="text-sm font-medium text-[var(--theme-subtext)]">
              {t("noMatches")}
            </span>
          </div>
        ) : (
          filtered.map((tour, idx) => {
            const isFull = tour.filledSlots >= tour.totalSlots;
            const isJoined = !!tour.registered;
            const pct = Math.round((tour.filledSlots / tour.totalSlots) * 100);

            return (
              <motion.div
                key={tour.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06, duration: 0.4 }}
                className="glass hover-lift animate-stat-pop relative overflow-hidden rounded-2xl p-4"
                style={{ animationDelay: `${idx * 0.15}s` }}
              >
                {/* Type badge */}
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold leading-tight text-[var(--theme-text)]">
                      {tour.name}
                    </h3>
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-[var(--theme-subtext)]">
                      <MapPinIcon size={12} />
                      <span>{tour.map}</span>
                    </div>
                  </div>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white"
                    style={{ background: "var(--theme-primary)" }}
                  >
                    {tour.type}
                  </span>
                </div>

                {/* Meta row */}
                <div className="mb-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-[var(--theme-subtext)]">
                    <CalendarIcon size={12} />
                    <span>{fmtDate(tour.startDate, useAppStore.getState().language)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--theme-subtext)]">
                    <ClockIcon size={12} />
                    <span>{fmtTime(tour.startDate, useAppStore.getState().language)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--theme-text)]">
                    <CrownIcon size={12} />
                    <span>
                      {t("prize")}: {fmtAmount(tour.prizePool, showUSD)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--theme-text)]">
                    <TagMiniIcon />
                    <span>
                      {t("entry")}: {fmtAmount(tour.entryFee, showUSD)}
                    </span>
                  </div>
                </div>

                {/* Slots progress */}
                <div className="mb-3">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 font-medium text-[var(--theme-subtext)]">
                      <UsersIcon size={12} />
                      {t("slots")}
                    </span>
                    <span className="font-bold text-[var(--theme-text)]">
                      {tour.filledSlots}/{tour.totalSlots}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.06 }}
                      className="h-full rounded-full"
                      style={{
                        background:
                          pct >= 90
                            ? "linear-gradient(90deg, #DC2626, #7D0D0D)"
                            : "linear-gradient(90deg, #0066CC, #00518E)",
                      }}
                    />
                  </div>
                </div>

                {/* Room Access button — only for joined matches.
                    Does NOT auto-display credentials. Shows locked state if room not published. */}
                {isJoined && (
                  <button
                    type="button"
                    onClick={() => setRoomAccess(tour)}
                    className="mb-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition"
                    style={{
                      background:
                        tour.roomRevealed && tour.roomId
                          ? "linear-gradient(135deg, #00518E, #003d6b)"
                          : "rgba(128, 128, 128, 0.15)",
                      color: tour.roomRevealed && tour.roomId ? "#FFFFFF" : "var(--theme-subtext)",
                    }}
                  >
                    <LockIcon size={12} />
                    {tour.roomRevealed && tour.roomId
                      ? t("roomAccessBtn")
                      : t("roomLocked")}
                  </button>
                )}

                {/* Action */}
                {isJoined ? (
                  <div
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white"
                    style={{ background: "linear-gradient(135deg, #16a34a, #15803d)" }}
                  >
                    {t("joined")}
                  </div>
                ) : isFull ? (
                  <div className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-black/10 text-xs font-bold uppercase tracking-wider text-[var(--theme-subtext)]">
                    {t("full")}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setJoining(tour)}
                    className="btn-glow flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white shadow-md"
                    style={{ background: "var(--theme-primary)" }}
                  >
                    {t("join")}
                    <ArrowRightIcon size={14} />
                  </button>
                )}
              </motion.div>
            );
          })
        )}
      </div>

      {/* Load more (no-op since we load all) */}
      {!loading && filtered.length > 0 && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={fetchData}
            className="glass hover-lift flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider text-[var(--theme-text)]"
          >
            <RefreshIcon size={12} />
            {t("loadMore")}
          </button>
        </div>
      )}

      {/* Join confirm dialog */}
      <Dialog open={!!joining} onOpenChange={(o) => !o && setJoining(null)}>
        <DialogContent className="glass-strong max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-black" style={{ color: "var(--theme-text)" }}>
              {t("joinConfirmTitle")}
            </DialogTitle>
            <DialogDescription className="text-center text-sm text-[var(--theme-subtext)]">
              {joining?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-2xl bg-black/5 p-4 text-center">
            <div className="text-xs uppercase tracking-wider text-[var(--theme-subtext)]">
              {t("entryFee")}
            </div>
            <div className="text-3xl font-black" style={{ color: "var(--theme-text)" }}>
              {fmtAmount(joining?.entryFee ?? 0, showUSD)}
            </div>
            <div className="mt-1 text-xs text-[var(--theme-subtext)]">
              {t("joinConfirmBody")}
            </div>
          </div>

          <DialogFooter className="flex-row gap-2">
            <Button
              variant="outline"
              className="flex-1 rounded-xl"
              onClick={() => setJoining(null)}
              disabled={joinLoading}
            >
              {t("cancel")}
            </Button>
            <Button
              className="btn-glow flex-1 rounded-xl text-white"
              style={{ background: "var(--theme-primary)" }}
              onClick={handleJoin}
              disabled={joinLoading}
            >
              {joinLoading ? (
                <>
                  <RefreshIcon size={14} className="animate-spin" />
                  {t("loading")}
                </>
              ) : (
                t("confirm")
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Room Access Modal — shows room ID + password only when user clicks, with copy buttons + blur + 30s auto-hide */}
      <RoomAccessModal
        open={!!roomAccess}
        onOpenChange={(o) => !o && setRoomAccess(null)}
        tournamentName={roomAccess?.name || ""}
        roomId={roomAccess?.roomId || null}
        roomPassword={roomAccess?.roomPassword || null}
        roomRevealed={!!roomAccess?.roomRevealed}
      />
    </div>
  );
}

// Small inline icons (kept private to this file)
function WalletMiniIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  );
}

function TagMiniIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </svg>
  );
}
