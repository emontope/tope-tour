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
import { LockIcon, ClockIcon } from "@/components/icons";
import CopyField from "@/components/CopyField";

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
  const [secondsLeft, setSecondsLeft] = useState(30);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Anti-leak: auto-hide after 30 seconds
  useEffect(() => {
    if (!open) return;

    // Reset transient state on open. CopyField manages its own copied/revealed
    // state internally, so we only need to track the countdown here.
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
      setSecondsLeft(30);
    };
  }, [open, onOpenChange]);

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

            {/* Room ID (copyable via CopyField) */}
            <CopyField
              label={t("roomId")}
              value={roomId}
              mono
            />

            {/* Room Password (sensitive — blurred until revealed, copyable via CopyField) */}
            <CopyField
              label={t("roomPassword")}
              value={roomPassword}
              mono
              sensitive
            />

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
