"use client";

import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/lib/store";
import { CopyIcon, CheckIcon } from "@/components/icons";

/**
 * Copy a string to the clipboard with a toast confirmation.
 * Returns true on success, false on failure.
 */
export async function copyToClipboard(
  text: string,
  toast?: { title: string; description: string; variant?: "default" | "destructive" }
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    if (toast) {
      // toast is invoked by the caller via useToast
    }
    return true;
  } catch {
    // Fallback for older browsers
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      return true;
    } catch {
      return false;
    }
  }
}

interface CopyFieldProps {
  label: string;
  value: string | null | undefined;
  mono?: boolean;
  className?: string;
  /** If true, the value is blurred until hovered/revealed (for sensitive data) */
  sensitive?: boolean;
}

/**
 * Reusable copy-to-clipboard field.
 * Renders a label + value row with a copy button.
 * Clicking the value OR the copy button copies to clipboard + shows toast.
 *
 * Usage:
 * <CopyField label="Referral Code" value={user.referralCode} mono />
 * <CopyField label="Transaction ID" value={tx.txId} mono />
 * <CopyField label="Room Password" value={password} sensitive />
 */
export default function CopyField({
  label,
  value,
  mono = false,
  className = "",
  sensitive = false,
}: CopyFieldProps) {
  const t = useT();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: t("success"),
        description: t("copiedToClipboard"),
      });
    } else {
      toast({
        title: t("error"),
        description: "Copy failed",
        variant: "destructive",
      });
    }
  };

  const displayValue = value || "—";

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-lg border border-[var(--neutral-border)] bg-[var(--neutral-bg-secondary)] px-3 py-2 ${className}`}
    >
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
          {label}
        </div>
        <div
          className={`truncate text-sm font-bold text-[var(--neutral-text)] ${mono ? "font-mono" : ""}`}
          style={{
            filter: sensitive && !revealed ? "blur(5px)" : "none",
            cursor: sensitive ? "pointer" : "copy",
          }}
          onClick={() => (sensitive ? setRevealed(!revealed) : handleCopy())}
          title={sensitive ? (revealed ? t("hide") : t("reveal")) : t("copy")}
        >
          {displayValue}
        </div>
      </div>
      <div className="flex shrink-0 gap-1">
        {sensitive && (
          <button
            type="button"
            onClick={() => setRevealed(!revealed)}
            className="flex h-7 items-center justify-center rounded-md border border-[var(--neutral-border-strong)] px-2 text-[10px] font-bold text-[var(--neutral-text-secondary)] transition hover:bg-[var(--neutral-bg-tertiary)]"
          >
            {revealed ? t("hide") : t("reveal")}
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          disabled={!value}
          className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--neutral-accent)] text-white transition hover:opacity-80 disabled:opacity-30"
          aria-label={t("copy")}
        >
          {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
        </button>
      </div>
    </div>
  );
}
