"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAppStore, useT } from "@/lib/store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useSocket } from "@/hooks/use-socket";
import { Skeleton } from "@/components/ui/skeleton";
import { TrophyIcon, CrownIcon } from "@/components/icons";
import type { LeaderboardEntry } from "@/lib/types";

function getInitials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function ProBadge({ status }: { status: string }) {
  if (status === "pro") {
    return (
      <span
        className="badge-glow rounded-md px-1.5 py-0.5 text-[9px] font-black text-white"
        style={{ background: "var(--theme-primary)" }}
      >
        PRO
      </span>
    );
  }
  if (status === "max") {
    return (
      <span className="badge-max rounded-md bg-gradient-to-r from-amber-400 to-yellow-500 px-1.5 py-0.5 text-[9px] font-black text-black">
        MAX
      </span>
    );
  }
  return null;
}

export default function LeaderboardScreen() {
  const t = useT();
  const { toast } = useToast();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res: any = await api.get("/api/leaderboard");
      setEntries(res?.leaderboard || []);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  // Real-time: refetch + toast on leaderboard updates
  useSocket({
    onLeaderboardUpdated: () => {
      fetchLeaderboard();
      toast({ description: t("leaderboardUpdated") });
    },
  });

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  // Reorder podium: 2nd, 1st, 3rd
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
  const podiumStyles: Record<number, { color: string; height: string; size: string; rank: number }> = {
    0: { color: "#C0C0C0", height: "h-32", size: "h-16 w-16", rank: 2 },
    1: { color: "#FFD700", height: "h-40", size: "h-20 w-20", rank: 1 },
    2: { color: "#CD7F32", height: "h-28", size: "h-14 w-14", rank: 3 },
  };

  return (
    <div className="px-4 pb-28 pt-4">
      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-5 flex items-center gap-2"
      >
        <div
          className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
          style={{ background: "var(--theme-primary)" }}
        >
          <TrophyIcon size={18} />
        </div>
        <h1 className="text-2xl font-black tracking-tight" style={{ color: "var(--theme-text)" }}>
          {t("leaderboardTitle")}
        </h1>
      </motion.div>

      {loading ? (
        <div className="space-y-3">
          <div className="flex justify-around gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40 w-1/3 rounded-2xl" />
            ))}
          </div>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-2xl" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="glass flex h-44 items-center justify-center rounded-2xl text-sm text-[var(--theme-subtext)]">
          {t("noData")}
        </div>
      ) : (
        <>
          {/* Podium */}
          <div className="mb-6 flex items-end justify-around gap-2 px-2">
            {podiumOrder.map((entry, idx) => {
              const style = podiumStyles[idx];
              const isFirst = idx === 1;
              return (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.15, duration: 0.5 }}
                  className="animate-stat-pop flex flex-1 flex-col items-center"
                  style={{ animationDelay: `${idx * 0.2}s` }}
                >
                  {/* Rank badge */}
                  <div
                    className={`mb-1 flex items-center justify-center rounded-full text-xs font-black text-white shadow-md ${
                      isFirst ? "h-7 w-7" : "h-5 w-5"
                    }`}
                    style={{ background: style.color }}
                  >
                    {style.rank}
                  </div>

                  {/* Avatar */}
                  <div
                    className={`${style.size} relative flex items-center justify-center rounded-full font-bold text-white shadow-lg`}
                    style={{
                      background: `linear-gradient(135deg, ${style.color}, ${style.color}cc)`,
                      border: `3px solid ${style.color}`,
                      transform: isFirst ? "translateY(-8px)" : "none",
                    }}
                  >
                    {entry.avatarUrl ? (
                      <img
                        src={entry.avatarUrl}
                        alt={entry.name}
                        className="h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      <span className={isFirst ? "text-xl" : "text-base"}>
                        {getInitials(entry.name)}
                      </span>
                    )}
                    {isFirst && (
                      <div
                        className="absolute -top-6 flex h-6 w-6 items-center justify-center"
                        style={{ color: style.color }}
                      >
                        <CrownIcon size={22} />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="mt-2 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <span
                        className={`block max-w-[80px] truncate font-bold ${
                          isFirst ? "text-sm" : "text-xs"
                        } text-[var(--theme-text)]`}
                      >
                        @{entry.username}
                      </span>
                      <ProBadge status={entry.proStatus} />
                    </div>
                    <div
                      className={`font-black ${isFirst ? "text-base" : "text-xs"}`}
                      style={{ color: style.color }}
                    >
                      {entry.score.toLocaleString()} {t("points")}
                    </div>
                  </div>

                  {/* Pedestal */}
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: "auto" }}
                    transition={{ delay: 0.3 + idx * 0.1, duration: 0.5 }}
                    className={`glass mt-2 w-full ${style.height} rounded-t-xl`}
                    style={{ borderTop: `3px solid ${style.color}` }}
                  />
                </motion.div>
              );
            })}
          </div>

          {/* Ranked list */}
          <div className="glass overflow-hidden rounded-2xl">
            <div className="tt-scroll max-h-[460px] overflow-y-auto">
              {rest.map((entry, idx) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="flex items-center gap-3 border-b border-black/5 px-4 py-3 last:border-b-0"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/10 text-xs font-bold text-[var(--theme-text)]">
                    {entry.rank}
                  </div>
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ background: "var(--theme-primary)" }}
                  >
                    {entry.avatarUrl ? (
                      <img
                        src={entry.avatarUrl}
                        alt={entry.name}
                        className="h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      getInitials(entry.name)
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-[var(--theme-text)]">
                        @{entry.username}
                      </span>
                      <ProBadge status={entry.proStatus} />
                    </div>
                    <div className="truncate text-[11px] text-[var(--theme-subtext)]">
                      {entry.name}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black" style={{ color: "var(--theme-text)" }}>
                      {entry.score.toLocaleString()}
                    </div>
                    <div className="text-[10px] uppercase text-[var(--theme-subtext)]">
                      {t("points")}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
