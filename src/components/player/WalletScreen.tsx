"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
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
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  RefreshIcon,
  CopyIcon,
  CheckIcon,
  ArrowRightIcon,
  PlusIcon,
  XIcon,
} from "@/components/icons";
import SlideToVerify from "./SlideToVerify";
import type { Settings, PaymentMethod } from "@/lib/types";

const TAKA_PER_USD = 110;
function takaToUSD(taka: number) {
  return taka / TAKA_PER_USD;
}
function fmtAmount(taka: number, showUSD: boolean) {
  return showUSD ? formatUSD(takaToUSD(taka)) : formatTaka(taka);
}

function fmtDate(iso: string, lang: string) {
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

interface TxRow {
  id: string;
  type: string;
  method: string | null;
  amount: number;
  status: string;
  createdAt: string;
  promoCode: string | null;
  promoBonus: number;
  txId?: string | null;
  withdrawNumber?: string | null;
}

export default function WalletScreen() {
  const t = useT();
  const user = useAppStore((s) => s.user);
  const showUSD = useAppStore((s) => s.showUSD);
  const toggleCurrency = useAppStore((s) => s.toggleCurrency);
  const { toast } = useToast();

  const [txs, setTxs] = useState<TxRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const fetchTxs = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/api/transactions").catch(() => ({ transactions: [] }));
      setTxs((res?.transactions || []).slice(0, 5));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTxs();
  }, [fetchTxs]);

  const handleDepositDone = async (payload: any) => {
    setDepositOpen(false);
    // If idempotent response (duplicate), show different message
    if (payload?.idempotent) {
      toast({
        title: t("success"),
        description: "Deposit already submitted (duplicate prevented)",
      });
    } else {
      toast({
        title: t("success"),
        description: t("depositFlow.success"),
      });
    }
    await fetchTxs();
    // Refresh user balance from backend (source of truth)
    try {
      const me: any = await api.get("/api/auth/me");
      if (me?.user) {
        useAppStore.getState().patchUser(me.user);
      }
    } catch {
      // ignore
    }
  };

  const handleWithdrawDone = async () => {
    setWithdrawOpen(false);
    toast({
      title: t("success"),
      description: t("withdrawFlow.success"),
    });
    await fetchTxs();
    // Refresh user balance from backend (source of truth)
    try {
      const me: any = await api.get("/api/auth/me");
      if (me?.user) {
        useAppStore.getState().patchUser(me.user);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="px-4 pb-28 pt-4">
      <h1
        className="mb-4 text-2xl font-black tracking-tight"
        style={{ color: "var(--neutral-text)" }}
      >
        {t("wallet")}
      </h1>

      {/* Premium card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="premium-card-bg relative mb-4 aspect-[1.6/1] w-full overflow-hidden rounded-3xl p-5 text-white shadow-2xl"
      >
        <div className="relative z-10 flex h-full flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-widest opacity-80">
                {t("cardHolder")}
              </div>
              <div className="text-base font-bold">{user?.name || "Player"}</div>
              <div className="text-xs opacity-80">@{user?.username}</div>
            </div>
            <button
              type="button"
              onClick={toggleCurrency}
              aria-label={t("toggleCurrency")}
              className="rounded-full bg-white/20 p-2 backdrop-blur-sm transition-transform active:scale-90"
            >
              <RefreshIcon size={14} />
            </button>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-widest opacity-80">
              {t("balance")}
            </div>
            <div className="text-3xl font-black tracking-tight">
              {fmtAmount(user?.balance ?? 0, showUSD)}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm font-black tracking-[0.2em]">
              TOPE TOUR
            </div>
            <div className="text-xs opacity-70">
              {user?.ttid}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Action buttons */}
      <div className="mb-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setDepositOpen(true)}
          className="glass-neutral flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold uppercase tracking-wider"
          style={{ background: "#2563EB", color: "white" }}
        >
          <PlusIcon size={16} />
          {t("deposit")}
        </button>
        <button
          type="button"
          onClick={() => setWithdrawOpen(true)}
          className="glass-neutral flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-bold uppercase tracking-wider"
          style={{ borderColor: "#2563EB", color: "#2563EB" }}
        >
          <ArrowRightIcon size={16} />
          {t("withdraw")}
        </button>
      </div>

      {/* Recent transactions */}
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
          {t("recentTransactions")}
        </h2>
        {loading ? (
          <Skeleton className="h-32 w-full rounded-2xl" />
        ) : txs.length === 0 ? (
          <div className="glass-neutral flex h-24 items-center justify-center rounded-2xl text-sm text-[var(--neutral-text-secondary)]">
            {t("noHistory")}
          </div>
        ) : (
          <div className="glass-neutral overflow-hidden rounded-xl">
            <div className="tt-scroll max-h-80 overflow-y-auto">
              {txs.map((tx) => (
                <TxRowItem key={tx.id} tx={tx} showUSD={showUSD} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Deposit dialog */}
      <DepositDialog
        open={depositOpen}
        onOpenChange={setDepositOpen}
        onComplete={handleDepositDone}
      />

      {/* Withdraw dialog */}
      <WithdrawDialog
        open={withdrawOpen}
        onOpenChange={setWithdrawOpen}
        onComplete={handleWithdrawDone}
      />
    </div>
  );
}

function TxRowItem({ tx, showUSD }: { tx: TxRow; showUSD: boolean }) {
  const t = useT();
  const { toast } = useToast();
  const isDeposit = tx.type === "deposit" || tx.type === "redeem";
  const isApproved = tx.status === "approved";
  const isPending = tx.status === "pending";
  const isRejected = tx.status === "rejected";

  const amount = Math.abs(tx.amount) + (tx.promoBonus || 0);
  const refId = tx.txId || tx.withdrawNumber;

  const handleCopyRef = async () => {
    if (!refId) return;
    try {
      await navigator.clipboard.writeText(refId);
      toast({ title: t("success"), description: t("copiedToClipboard") });
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex items-center justify-between border-b border-black/5 px-4 py-3 last:border-b-0">
      <div className="flex items-center gap-3">
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-full text-xs ${
            isPending
              ? "bg-amber-100"
              : isApproved
                ? "bg-green-100"
                : "bg-red-100"
          }`}
        >
          {isPending ? (
            <span className="h-2 w-2 rounded-full bg-amber-500" />
          ) : isApproved ? (
            <CheckIcon size={14} className="text-green-600" />
          ) : (
            <XIcon size={14} className="text-red-600" />
          )}
        </div>
        <div>
          <div className="text-xs font-bold uppercase text-[var(--neutral-text)]">
            {isDeposit ? t("deposit") : t("withdraw")}
          </div>
          <div className="text-[10px] text-[var(--neutral-text-secondary)]">
            {fmtDate(tx.createdAt, useAppStore.getState().language)}
            {tx.method ? ` · ${tx.method}` : ""}
          </div>
          {refId && (
            <button
              type="button"
              onClick={handleCopyRef}
              className="mt-0.5 flex items-center gap-1 text-[10px] font-mono text-[var(--neutral-text-tertiary)] transition hover:text-[var(--neutral-accent)]"
              title={t("copy")}
            >
              <CopyIcon size={9} />
              {refId.length > 16 ? `${refId.slice(0, 16)}...` : refId}
            </button>
          )}
        </div>
      </div>
      <div className="text-right">
        <div className={`text-sm font-bold ${isDeposit ? "text-green-600" : "text-[var(--neutral-text)]"}`}>
          {isDeposit ? "+" : "−"}
          {fmtAmount(amount, showUSD)}
        </div>
        <div className="text-[10px] uppercase text-[var(--neutral-text-secondary)]">
          {isPending
            ? t("pending")
            : isApproved
              ? t("approved")
              : t("rejected")}
        </div>
      </div>
    </div>
  );
}

/* ----------------------- Deposit Dialog ----------------------- */

interface DepositDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onComplete: (payload: any) => void;
}

function DepositDialog({ open, onOpenChange, onComplete }: DepositDialogProps) {
  const t = useT();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [amount, setAmount] = useState("");
  const [promo, setPromo] = useState("");
  const [txId, setTxId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [copied, setCopied] = useState(false);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (open) {
      api.get("/api/settings").then((s: any) => setSettings(s)).catch(() => {});
      setStep(1);
      setMethod(null);
      setAmount("");
      setPromo("");
      setTxId("");
      setSubmitting(false);
      setCopied(false);
      setShake(false);

      // Auto-apply promo code from URL (?promo=SUMMER50)
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const promo = params.get("promo");
        if (promo) {
          setPromo(promo.toUpperCase());
        }
      }
    }
  }, [open]);

  const minDeposit = settings?.minDeposit ?? 20;
  const amt = Number(amount) || 0;
  const targetNumber =
    method === "bKash" ? settings?.bkashNumber : settings?.nagadNumber;

  const handleCopy = async () => {
    if (!targetNumber) return;
    try {
      await navigator.clipboard.writeText(targetNumber);
      setCopied(true);
      toast({ title: t("depositFlow.copied") });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  // Validation function called by SlideToVerify before allowing swipe completion
  const validateDeposit = () => {
    if (!method) {
      return { valid: false, message: t("depositFlow.selectMethod") };
    }
    if (amt < minDeposit) {
      return { valid: false, message: t("depositFlow.minDeposit") };
    }
    if (!txId.trim() || txId.trim().length < 4) {
      return { valid: false, message: t("depositFlow.invalidTxId") };
    }
    return { valid: true };
  };

  const handleValidationFail = (message: string) => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
    toast({ title: t("error"), description: message, variant: "destructive" });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // Generate idempotency key for this swipe attempt — prevents duplicate
      // transactions if the user double-swipes or the network retries.
      const idempotencyKey = `dep-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const res = await api.post("/api/transactions", {
        type: "deposit",
        method,
        amount: amt,
        txId: txId.trim(),
        promoCode: promo.trim() || undefined,
        idempotencyKey,
      });
      // Backend is source of truth — use its response for status + balance
      onComplete(res);
    } catch (err: any) {
      toast({ title: t("error"), description: err?.message || "Failed", variant: "destructive" });
      setShake(true);
      setTimeout(() => setShake(false), 600);
    } finally {
      setSubmitting(false);
    }
  };

  const next = () => setStep((s) => Math.min(5, s + 1));
  const back = () => setStep((s) => Math.max(1, s - 1));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-h-[90vh] overflow-y-auto rounded-3xl tt-scroll">
        <DialogHeader>
          <DialogTitle className="text-center text-lg font-black" style={{ color: "var(--neutral-text)" }}>
            {t("deposit")}
          </DialogTitle>
          <DialogDescription className="text-center text-xs text-[var(--neutral-text-secondary)]">
            {t("depositFlow.step1")} → {t("depositFlow.step5")}
          </DialogDescription>
        </DialogHeader>

        {/* Stepper */}
        <div className="mb-4 flex items-center justify-center gap-1.5">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                s <= step ? "w-8" : "w-4"
              }`}
              style={{
                background: s <= step ? "#2563EB" : "var(--neutral-bg-tertiary)",
              }}
            />
          ))}
        </div>

        {/* Step content */}
        <div className="min-h-[180px]">
          {step === 1 && (
            <div className="space-y-2">
              <p className="mb-2 text-center text-sm font-medium text-[var(--neutral-text)]">
                {t("depositFlow.step1")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(["bKash", "Nagad"] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMethod(m);
                      next();
                    }}
                    className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all ${
                      method === m
                        ? "border-blue-600"
                        : "border-transparent bg-[var(--neutral-bg-tertiary)]"
                    }`}
                  >
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-full text-white"
                      style={{
                        background: m === "bKash" ? "#E2136E" : "#F5A623",
                      }}
                    >
                      <span className="text-sm font-black">{m === "bKash" ? "bK" : "N"}</span>
                    </div>
                    <span className="text-xs font-bold uppercase">{m}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-center text-sm font-medium text-[var(--neutral-text)]">
                {t("depositFlow.step2")} ({method})
              </p>
              <div className="glass-neutral rounded-xl p-4 text-center">
                <div className="text-xs uppercase text-[var(--neutral-text-secondary)]">
                  {method} Number
                </div>
                <div className="my-2 text-xl font-mono font-bold tracking-wider text-[var(--neutral-text)]">
                  {targetNumber || "—"}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="mx-auto flex items-center gap-1.5 rounded-full bg-[#00518E]/10 px-3 py-1.5 text-xs font-bold text-[#00518E]"
                >
                  {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
                  {t("depositFlow.copyLast4")}
                </button>
              </div>
              <p className="px-2 text-center text-[10px] text-[var(--neutral-text-secondary)]">
                Send money via Send Money option. Keep the SMS Transaction ID for next step.
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-center text-sm font-medium text-[var(--neutral-text)]">
                {t("depositFlow.step3")}
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[var(--neutral-text-secondary)]">
                  {t("depositFlow.enterAmount")} (৳)
                </label>
                <Input
                  type="number"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={`${minDeposit}`}
                  className="h-12 rounded-xl text-base"
                />
                <p className="mt-1 text-[10px] text-[var(--neutral-text-secondary)]">
                  {t("depositFlow.minDeposit")}
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[var(--neutral-text-secondary)]">
                  {t("promoCode")}
                </label>
                <Input
                  type="text"
                  value={promo}
                  onChange={(e) => setPromo(e.target.value)}
                  placeholder="OPTIONAL"
                  className="h-12 rounded-xl text-base"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <p className="text-center text-sm font-medium text-[var(--neutral-text)]">
                {t("depositFlow.step4")}
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[var(--neutral-text-secondary)]">
                  {t("depositFlow.enterTxId")}
                </label>
                <Input
                  type="text"
                  value={txId}
                  onChange={(e) => setTxId(e.target.value)}
                  placeholder="9XKQ12345AB"
                  className="h-12 rounded-xl font-mono text-base"
                />
              </div>
              <div className="glass-neutral rounded-lg p-3 text-xs text-[var(--neutral-text-secondary)]">
                Amount: <span className="font-bold text-[var(--neutral-text)]">৳{amt}</span>
                {promo && <span> · Promo: <span className="font-bold text-[var(--neutral-text)]">{promo}</span></span>}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className={`space-y-4 ${shake ? "animate-shake-error" : ""}`}>
              <p className="text-center text-sm font-medium text-[var(--neutral-text)]">
                {t("depositFlow.step5")}
              </p>
              <SlideToVerify
                onComplete={handleSubmit}
                disabled={submitting}
                validate={validateDeposit}
                onValidationFail={handleValidationFail}
              />
              {submitting && (
                <p className="text-center text-xs text-[var(--neutral-text-secondary)]">
                  <RefreshIcon size={12} className="mr-1 inline animate-spin" />
                  {t("depositFlow.processing")}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Nav buttons */}
        {step < 5 && (
          <div className="mt-4 flex gap-2">
            {step > 1 && (
              <Button
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={back}
              >
                {t("back")}
              </Button>
            )}
            <Button
              className="btn-glow flex-1 rounded-xl text-white"
              style={{ background: "#2563EB" }}
              onClick={next}
              disabled={step === 1 && !method}
            >
              {t("next")}
              <ArrowRightIcon size={14} />
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ----------------------- Withdraw Dialog ----------------------- */

interface WithdrawDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onComplete: () => void;
}

function WithdrawDialog({ open, onOpenChange, onComplete }: WithdrawDialogProps) {
  const t = useT();
  const { toast } = useToast();
  const user = useAppStore((s) => s.user);
  const [step, setStep] = useState(1);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [copied, setCopied] = useState(false);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (open) {
      api.get("/api/settings").then((s: any) => setSettings(s)).catch(() => {});
      setStep(1);
      setMethod(null);
      setAmount("");
      setPhone("");
      setSubmitting(false);
      setCopied(false);
      setShake(false);
    }
  }, [open]);

  const minWithdraw = settings?.minWithdraw ?? 50;
  const amt = Number(amount) || 0;
  const targetNumber =
    method === "bKash" ? settings?.bkashNumber : settings?.nagadNumber;

  const handleCopy = async () => {
    if (!targetNumber) return;
    try {
      await navigator.clipboard.writeText(targetNumber);
      setCopied(true);
      toast({ title: t("depositFlow.copied") });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  // Validation function called by SlideToVerify before allowing swipe completion
  const validateWithdraw = () => {
    if (!method) {
      return { valid: false, message: t("depositFlow.selectMethod") };
    }
    if (amt < minWithdraw) {
      return { valid: false, message: t("withdrawFlow.minWithdraw") };
    }
    if (!phone.trim() || phone.trim().length < 6) {
      return { valid: false, message: t("withdrawFlow.enterPhone") };
    }
    if ((user?.balance ?? 0) < amt) {
      return { valid: false, message: t("insufficientBalance") };
    }
    return { valid: true };
  };

  const handleValidationFail = (message: string) => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
    toast({ title: t("error"), description: message, variant: "destructive" });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // Generate idempotency key for this swipe attempt — prevents duplicate
      const idempotencyKey = `wd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      await api.post("/api/transactions", {
        type: "withdraw",
        method,
        amount: amt,
        withdrawNumber: phone.trim(),
        idempotencyKey,
      });
      // Backend is source of truth — onComplete triggers refetch of balance + transactions
      onComplete();
    } catch (err: any) {
      toast({ title: t("error"), description: err?.message || "Failed", variant: "destructive" });
      setShake(true);
      setTimeout(() => setShake(false), 600);
    } finally {
      setSubmitting(false);
    }
  };

  const next = () => setStep((s) => Math.min(4, s + 1));
  const back = () => setStep((s) => Math.max(1, s - 1));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-h-[90vh] overflow-y-auto rounded-3xl tt-scroll">
        <DialogHeader>
          <DialogTitle className="text-center text-lg font-black" style={{ color: "var(--neutral-text)" }}>
            {t("withdraw")}
          </DialogTitle>
          <DialogDescription className="text-center text-xs text-[var(--neutral-text-secondary)]">
            {t("depositFlow.step1")} → {t("depositFlow.step5")}
          </DialogDescription>
        </DialogHeader>

        {/* Stepper (4 steps) */}
        <div className="mb-4 flex items-center justify-center gap-1.5">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                s <= step ? "w-8" : "w-4"
              }`}
              style={{
                background: s <= step ? "#2563EB" : "var(--neutral-bg-tertiary)",
              }}
            />
          ))}
        </div>

        <div className="min-h-[180px]">
          {step === 1 && (
            <div className="space-y-2">
              <p className="mb-2 text-center text-sm font-medium text-[var(--neutral-text)]">
                {t("depositFlow.step1")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(["bKash", "Nagad"] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMethod(m);
                      next();
                    }}
                    className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all ${
                      method === m
                        ? "border-blue-600"
                        : "border-transparent bg-[var(--neutral-bg-tertiary)]"
                    }`}
                  >
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-full text-white"
                      style={{
                        background: m === "bKash" ? "#E2136E" : "#F5A623",
                      }}
                    >
                      <span className="text-sm font-black">{m === "bKash" ? "bK" : "N"}</span>
                    </div>
                    <span className="text-xs font-bold uppercase">{m}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-center text-sm font-medium text-[var(--neutral-text)]">
                {t("depositFlow.step2")} ({method})
              </p>
              <div className="glass-neutral rounded-xl p-4 text-center">
                <div className="text-xs uppercase text-[var(--neutral-text-secondary)]">
                  {method} Number
                </div>
                <div className="my-2 text-xl font-mono font-bold tracking-wider text-[var(--neutral-text)]">
                  {targetNumber || "—"}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="mx-auto flex items-center gap-1.5 rounded-full bg-[#00518E]/10 px-3 py-1.5 text-xs font-bold text-[#00518E]"
                >
                  {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
                  {t("depositFlow.copyLast4")}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-center text-sm font-medium text-[var(--neutral-text)]">
                {t("withdrawFlow.step3")}
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[var(--neutral-text-secondary)]">
                  {t("depositFlow.enterAmount")} (৳)
                </label>
                <Input
                  type="number"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={`${minWithdraw}`}
                  className="h-12 rounded-xl text-base"
                />
                <p className="mt-1 text-[10px] text-[var(--neutral-text-secondary)]">
                  {t("withdrawFlow.minWithdraw")} · {t("balance")}: ৳{user?.balance ?? 0}
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[var(--neutral-text-secondary)]">
                  {t("withdrawFlow.step3b")}
                </label>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="h-12 rounded-xl text-base"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className={`space-y-4 ${shake ? "animate-shake-error" : ""}`}>
              <p className="text-center text-sm font-medium text-[var(--neutral-text)]">
                {t("depositFlow.step5")}
              </p>
              <div className="glass-neutral rounded-lg p-3 text-xs text-[var(--neutral-text-secondary)]">
                Amount: <span className="font-bold text-[var(--neutral-text)]">৳{amt}</span>
                <span> · Method: <span className="font-bold text-[var(--neutral-text)]">{method}</span></span>
                <span> · Phone: <span className="font-bold text-[var(--neutral-text)]">{phone}</span></span>
              </div>
              <SlideToVerify
                onComplete={handleSubmit}
                disabled={submitting}
                validate={validateWithdraw}
                onValidationFail={handleValidationFail}
              />
              {submitting && (
                <p className="text-center text-xs text-[var(--neutral-text-secondary)]">
                  <RefreshIcon size={12} className="mr-1 inline animate-spin" />
                  {t("depositFlow.processing")}
                </p>
              )}
            </div>
          )}
        </div>

        {step < 4 && (
          <div className="mt-4 flex gap-2">
            {step > 1 && (
              <Button
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={back}
              >
                {t("back")}
              </Button>
            )}
            <Button
              className="btn-glow flex-1 rounded-xl text-white"
              style={{ background: "#2563EB" }}
              onClick={next}
              disabled={step === 1 && !method}
            >
              {t("next")}
              <ArrowRightIcon size={14} />
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
