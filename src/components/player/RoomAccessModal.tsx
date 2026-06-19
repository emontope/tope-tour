"use client";

import { useEffect, useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useT } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";
import { LockIcon, CopyIcon, CheckIcon, ClockIcon } from "@/components/icons";

interface RoomAccessModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tournamentName: string;
  roomId: string | null;
  roomPassword: string | null;
  roomRevealed: boolean;
}

export default function RoomAccessModal({
  open,
  onOpenChange,
  tournamentName,
  roomId,
  roomPassword,
  roomRevealed,
}: RoomAccessModalProps) {
  const t = useT();
  const { toast } = useToast();
  const [idCopied, setIdCopied] = useState(false);
  const [passCopied, setPassCopied] = useState(false);
  const [passwordRevealed, setPasswordRevealed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Anti-leak: auto-hide after 30 seconds
  useEffect(() => {
    if (!open) return;

    // Reset reveal state via a remount key trick: the parent controls `open`,
    // and we reset transient state here only on first open tick.
    const startTime = Date.now();

    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const remaining = 30 - elapsed;
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        onOpenChange(false);
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      // Reset transient state on close
      setPasswordRevealed(false);
      setIdCopied(false);
      setPassCopied(false);
      setSecondsLeft(30);
    };
  }, [open, onOpenChange]);

  const copyToClipboard = async (text: string, type: "id" | "pass") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "id") {
        setIdCopied(true);
        setTimeout(() => setIdCopied(false), 2000);
      } else {
        setPassCopied(true);
        setTimeout(() => setPassCopied(false), 2000);
      }
      toast({
        title: t("success"),
        description: t("copiedToClipboard"),
      });
    } catch {
      toast({
        title: t("error"),
        description: "Copy failed",
        variant: "destructive",
      });
    }
  };

  // Room not published state
  const roomAvailable = roomRevealed && roomId;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-neutral-strong max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-center text-lg font-black text-[var(--neutral-text)]">
            <LockIcon size={18} />
            {t("roomAccess")}
          </DialogTitle>
          <DialogDescription className="text-center text-xs text-[var(--neutral-text-secondary)]">
            {tournamentName}
          </DialogDescription>
        </DialogHeader>

        {roomAvailable ? (
          <div className="space-y-4">
            {/* Auto-hide countdown bar */}
            <div className="flex items-center justify-center gap-1.5 rounded-lg bg-[var(--neutral-bg-tertiary)] px-3 py-1.5">
              <ClockIcon size={12} className="text-[var(--neutral-text-secondary)]" />
              <span className="text-[10px] font-semibold text-[var(--neutral-text-secondary)]">
                {t("autoHideIn")} {secondsLeft}s
              </span>
            </div>

            {/* Room ID */}
            <div className="rounded-xl border border-[var(--neutral-border)] bg-[var(--neutral-bg-secondary)] p-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
                {t("roomId")}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-base font-bold text-[var(--neutral-text)]">
                  {roomId}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(roomId!, "id")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--neutral-accent)] text-white transition hover:opacity-80"
                  aria-label={t("copy")}
                >
                  {idCopied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                </button>
              </div>
            </div>

            {/* Room Password (blurred until click) */}
            <div className="rounded-xl border border-[var(--neutral-border)] bg-[var(--neutral-bg-secondary)] p-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
                {t("roomPassword")}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="cursor-pointer truncate font-mono text-base font-bold text-[var(--neutral-text)] transition select-none"
                  onClick={() => setPasswordRevealed(!passwordRevealed)}
                  style={{
                    filter: passwordRevealed ? "none" : "blur(6px)",
                  }}
                  title={passwordRevealed ? t("hide") : t("reveal")}
                >
                  {roomPassword || "—"}
                </span>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => setPasswordRevealed(!passwordRevealed)}
                    className="flex h-8 items-center justify-center rounded-lg border border-[var(--neutral-border-strong)] px-2 text-[10px] font-bold text-[var(--neutral-text-secondary)] transition hover:bg-[var(--neutral-bg-tertiary)]"
                  >
                    {passwordRevealed ? t("hide") : t("reveal")}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(roomPassword || "", "pass")}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--neutral-accent)] text-white transition hover:opacity-80"
                    aria-label={t("copy")}
                  >
                    {passCopied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                  </button>
                </div>
              </div>
            </div>

            <p className="text-center text-[10px] text-[var(--neutral-text-tertiary)]">
              {t("roomAccessWarning")}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 py-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--neutral-bg-tertiary)]">
              <LockIcon size={24} className="text-[var(--neutral-text-tertiary)]" />
            </div>
            <p className="text-sm font-semibold text-[var(--neutral-text)]">
              {t("roomNotPublished")}
            </p>
            <p className="text-xs text-[var(--neutral-text-secondary)]">
              {t("roomNotPublishedDesc")}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
