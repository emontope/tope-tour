"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAppStore, useT } from "@/lib/store";
import { api, formatTaka, formatUSD } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ClipboardHistoryIcon,
  MapPinIcon,
  CrownIcon,
  LockIcon,
  CopyIcon,
} from "@/components/icons";
import { copyToClipboard } from "@/components/CopyField";

const TAKA_PER_USD = 110;
function fmtAmount(taka: number, showUSD: boolean) {
  return showUSD ? formatUSD(taka / TAKA_PER_USD) : formatTaka(taka);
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

function fmtDateTime(iso: string, lang: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

interface MatchHistoryItem {
  id: string;
  tournamentName: string;
  tournamentType: string;
  map: string;
  startDate: string;
  status: string;
  prizePool: number;
  roomRevealed: boolean;
  roomId: string | null;
  roomPassword: string | null;
  result: string | null;
  kills: number | null;
  position: number | null;
  prizeWon: number | null;
}

interface TxHistoryItem {
  id: string;
  type: string;
  method: string | null;
  amount: number;
  status: string;
  createdAt: string;
  approvedAt: string | null;
  promoCode: string | null;
  promoBonus: number;
  reason: string | null;
  txId?: string | null;
  withdrawNumber?: string | null;
}

export default function HistoryScreen() {
  const t = useT();
  const showUSD = useAppStore((s) => s.showUSD);
  const language = useAppStore((s) => s.language);
  const [matches, setMatches] = useState<MatchHistoryItem[]>([]);
  const [txs, setTxs] = useState<TxHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/api/history")
      .then((res: any) => {
        setMatches(res?.matches || []);
        setTxs(res?.transactions || []);
      })
      .catch(() => {
        setMatches([]);
        setTxs([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="px-4 pb-28 pt-4">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4 flex items-center gap-2"
      >
        <div
          className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
          style={{ background: "var(--theme-primary)" }}
        >
          <ClipboardHistoryIcon size={18} />
        </div>
        <h1 className="text-2xl font-black tracking-tight" style={{ color: "var(--theme-text)" }}>
          {t("history")}
        </h1>
      </motion.div>

      {/* Match history */}
      <section className="mb-6">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--theme-subtext)]">
          {t("matchHistory")}
        </h2>
        {loading ? (
          [0, 1].map((i) => <Skeleton key={i} className="mb-2 h-28 w-full rounded-2xl" />)
        ) : matches.length === 0 ? (
          <div className="glass flex h-24 items-center justify-center rounded-2xl text-sm text-[var(--theme-subtext)]">
            {t("noHistory")}
          </div>
        ) : (
          <div className="space-y-2">
            {matches.map((m, idx) => (
              <MatchCard
                key={m.id}
                m={m}
                idx={idx}
                showUSD={showUSD}
                lang={language}
                t={t}
              />
            ))}
          </div>
        )}
      </section>

      {/* Transaction history */}
      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--theme-subtext)]">
          {t("txHistory")}
        </h2>
        {loading ? (
          [0, 1].map((i) => <Skeleton key={i} className="mb-2 h-16 w-full rounded-2xl" />)
        ) : txs.length === 0 ? (
          <div className="glass flex h-24 items-center justify-center rounded-2xl text-sm text-[var(--theme-subtext)]">
            {t("noHistory")}
          </div>
        ) : (
          <div className="glass overflow-hidden rounded-2xl">
            <div className="tt-scroll max-h-96 overflow-y-auto">
              {txs.map((tx, idx) => (
                <TxHistoryRow
                  key={tx.id}
                  tx={tx}
                  idx={idx}
                  showUSD={showUSD}
                  lang={language}
                  t={t}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function MatchCard({
  m,
  idx,
  showUSD,
  lang,
  t,
}: {
  m: MatchHistoryItem;
  idx: number;
  showUSD: boolean;
  lang: string;
  t: (k: string) => string;
}) {
  // Determine result/status
  let statusColor = "#6C6C6C";
  let statusLabel = m.status;
  if (m.result === "won" || m.position === 1) {
    statusColor = "#16a34a";
    statusLabel = t("won");
  } else if (m.result === "eliminated" || (m.position && m.position > 10)) {
    statusColor = "#DC2626";
    statusLabel = t("eliminated");
  } else if (m.status === "completed") {
    statusColor = "#00518E";
    statusLabel = t("completed");
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.05 }}
      className="glass hover-lift rounded-2xl p-4"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold text-[var(--theme-text)]">
            {m.tournamentName}
          </h3>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--theme-subtext)]">
            <span
              className="rounded px-1.5 py-0.5 text-[9px] font-black uppercase text-white"
              style={{ background: "var(--theme-primary)" }}
            >
              {m.tournamentType}
            </span>
            <span className="flex items-center gap-0.5">
              <MapPinIcon size={10} />
              {m.map}
            </span>
          </div>
        </div>
        <span
          className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-white"
          style={{ background: statusColor }}
        >
          {statusLabel}
        </span>
      </div>

      <div className="flex flex-wrap gap-3 text-xs">
        <div className="flex items-center gap-1 text-[var(--theme-subtext)]">
          <span className="text-[10px] uppercase">{t("date")}:</span>
          <span className="font-medium text-[var(--theme-text)]">
            {fmtDate(m.startDate, lang)}
          </span>
        </div>
        {m.kills != null && (
          <div className="flex items-center gap-1 text-[var(--theme-subtext)]">
            <span className="text-[10px] uppercase">Kills:</span>
            <span className="font-bold text-[var(--theme-text)]">{m.kills}</span>
          </div>
        )}
        {m.position != null && (
          <div className="flex items-center gap-1 text-[var(--theme-subtext)]">
            <span className="text-[10px] uppercase">Pos:</span>
            <span className="font-bold text-[var(--theme-text)]">#{m.position}</span>
          </div>
        )}
        {m.prizeWon != null && m.prizeWon > 0 && (
          <div className="flex items-center gap-1 text-[var(--theme-subtext)]">
            <CrownIcon size={11} />
            <span className="font-bold text-green-600">
              {t("prizeWon")}: {fmtAmount(m.prizeWon, showUSD)}
            </span>
          </div>
        )}
      </div>

      {m.roomRevealed && m.roomId && (
        <div className="mt-2 rounded-lg border border-dashed border-[#00518E]/40 bg-[#00518E]/5 p-2">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#00518E]">
            <LockIcon size={10} />
            {t("roomId")}: <span className="font-mono">{m.roomId}</span>
            {m.roomPassword && (
              <span className="ml-2">
                {t("roomPassword")}: <span className="font-mono">{m.roomPassword}</span>
              </span>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function TxHistoryRow({
  tx,
  idx,
  showUSD,
  lang,
  t,
}: {
  tx: TxHistoryItem;
  idx: number;
  showUSD: boolean;
  lang: string;
  t: (k: string) => string;
}) {
  const isDeposit = tx.type === "deposit" || tx.type === "redeem";
  const amount = Math.abs(tx.amount) + (tx.promoBonus || 0);
  const refId = tx.txId || tx.withdrawNumber;

  let dotColor = "#B0B0B0";
  let statusLabel = tx.status;
  if (tx.status === "approved") {
    dotColor = "#16a34a";
    statusLabel = t("approved");
  } else if (tx.status === "pending") {
    dotColor = "#F5A623";
    statusLabel = t("pending");
  } else if (tx.status === "rejected") {
    dotColor = "#DC2626";
    statusLabel = t("rejected");
  }

  let typeLabel = tx.type;
  if (tx.type === "deposit") typeLabel = t("deposit");
  else if (tx.type === "withdraw") typeLabel = t("withdraw");
  else if (tx.type === "redeem") typeLabel = t("redeemCode");
  else if (tx.type === "subscription") typeLabel = "Subscription";
  else if (tx.type === "manual_adjust") typeLabel = "Adjust";

  const handleCopyRef = async () => {
    if (!refId) return;
    await copyToClipboard(refId);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: idx * 0.03 }}
      className="border-b border-black/5 px-4 py-3 last:border-b-0"
    >
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: dotColor }}
            />
            <span className="text-xs font-bold uppercase text-[var(--theme-text)]">
              {typeLabel}
            </span>
            {tx.method && (
              <span className="text-[10px] text-[var(--theme-subtext)]">
                · {tx.method}
              </span>
            )}
          </div>
          <div className="mt-0.5 text-[10px] text-[var(--theme-subtext)]">
            {fmtDateTime(tx.createdAt, lang)}
          </div>
          {refId && (
            <button
              type="button"
              onClick={handleCopyRef}
              className="mt-0.5 flex items-center gap-1 text-[10px] font-mono text-[var(--theme-subtext)] transition hover:text-[var(--neutral-accent)]"
              title={t("copy")}
            >
              <CopyIcon size={9} />
              {refId.length > 16 ? `${refId.slice(0, 16)}...` : refId}
            </button>
          )}
          {tx.reason && (
            <div className="mt-0.5 truncate text-[10px] text-[var(--theme-subtext)]">
              {tx.reason}
            </div>
          )}
        </div>
        <div className="ml-2 text-right">
          <div
            className={`text-sm font-black ${isDeposit ? "text-green-600" : "text-[var(--theme-text)]"}`}
          >
            {isDeposit ? "+" : "−"}
            {fmtAmount(amount, showUSD)}
          </div>
          <div
            className="text-[10px] font-semibold uppercase"
            style={{ color: dotColor }}
          >
            {statusLabel}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
