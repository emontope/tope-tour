"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAppStore, useT } from "@/lib/store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import {
  AtSignIcon,
  LockIcon,
  PersonIcon,
  MailIcon,
  RefreshIcon,
  GiftIcon,
} from "@/components/icons";

interface RegisterScreenProps {
  onSwitchToLogin: () => void;
}

// Lightweight phone icon (we don't have one in icons.tsx)
function PhoneIcon({ size = 18, ...props }: any) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

export default function RegisterScreen({ onSwitchToLogin }: RegisterScreenProps) {
  const t = useT();
  const { toast } = useToast();
  const setSplashDone = useAppStore((s) => s.setSplashDone);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  // Auto-apply referral code from URL (?ref=REF-JOHN1)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref");
      if (ref) {
        setReferralCode(ref.toUpperCase());
      }
    }
  }, []);

  const valid =
    fullName.trim().length >= 2 &&
    username.trim().length >= 3 &&
    /\S+@\S+\.\S+/.test(email) &&
    password.length >= 6 &&
    password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (password !== confirmPassword) {
      toast({
        title: t("error"),
        description: t("passwordMismatch"),
        variant: "destructive",
      });
      return;
    }
    if (!valid) {
      toast({
        title: t("error"),
        description: "Please fill all required fields correctly",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    try {
      await api.post("/api/auth/register", {
        fullName: fullName.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim() || undefined,
        referralCode: referralCode.trim() || undefined,
      });
      toast({ title: t("success"), description: t("registered") });
      setSplashDone(true);
      onSwitchToLogin();
    } catch (err: any) {
      let msg = err?.message || "Registration failed";
      if (msg.includes("Username")) msg = t("usernameExists");
      else if (msg.includes("Email")) msg = t("emailExists");
      toast({ title: t("error"), description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-transparent">
      {/* Decorative corner circles */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full opacity-40"
        style={{ background: "#D9D9D9" }}
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-20 h-72 w-72 rounded-full opacity-30"
        style={{ background: "#D9D9D9" }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col px-6 pb-10 pt-12">
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-[32px] font-black leading-tight tracking-tight"
          style={{ color: "var(--neutral-text)" }}
        >
          {t("signUp")}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-1 text-sm text-[var(--neutral-text-secondary)]"
        >
          {t("createAccount")}
        </motion.p>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="glass-neutral animate-card-slide-up mt-6 rounded-3xl p-6"
        >
          {/* Full name */}
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("fullName")} *
          </label>
          <div className="relative">
            <PersonIcon
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--neutral-text-secondary)]"
            />
            <Input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="John Doe"
              required
              className="h-12 rounded-xl border-[#D9D9D9] bg-white/60 pl-10 text-base"
            />
          </div>

          {/* Username */}
          <label className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("username")} *
          </label>
          <div className="relative">
            <AtSignIcon
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--neutral-text-secondary)]"
            />
            <Input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="johndoe"
              required
              className="h-12 rounded-xl border-[#D9D9D9] bg-white/60 pl-10 text-base"
            />
          </div>

          {/* Email */}
          <label className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("email")} *
          </label>
          <div className="relative">
            <MailIcon
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--neutral-text-secondary)]"
            />
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="john@example.com"
              required
              className="h-12 rounded-xl border-[#D9D9D9] bg-white/60 pl-10 text-base"
            />
          </div>

          {/* Phone */}
          <label className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("phone")}
          </label>
          <div className="relative">
            <PhoneIcon
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--neutral-text-secondary)]"
            />
            <Input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+8801XXXXXXXXX"
              className="h-12 rounded-xl border-[#D9D9D9] bg-white/60 pl-10 text-base"
            />
          </div>

          {/* Referral code (optional) */}
          <label className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("referralCode")}
          </label>
          <div className="relative">
            <GiftIcon
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--neutral-text-secondary)]"
            />
            <Input
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              placeholder={`${t("referralCode")} (${"optional"})`}
              className="h-12 rounded-xl border-[#D9D9D9] bg-white/60 pl-10 text-base font-mono uppercase"
              maxLength={12}
            />
          </div>

          {/* Password */}
          <label className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("password")} *
          </label>
          <div className="relative">
            <LockIcon
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--neutral-text-secondary)]"
            />
            <Input
              type={showPwd ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              required
              className="h-12 rounded-xl border-[#D9D9D9] bg-white/60 pl-10 pr-12 text-base"
            />
            <button
              type="button"
              onClick={() => setShowPwd((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#00518E]"
              tabIndex={-1}
            >
              {showPwd ? "HIDE" : "SHOW"}
            </button>
          </div>

          {/* Confirm password */}
          <label className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("confirmPassword")} *
          </label>
          <div className="relative">
            <LockIcon
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--neutral-text-secondary)]"
            />
            <Input
              type={showPwd ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-type password"
              required
              className={`h-12 rounded-xl bg-white/60 pl-10 text-base ${
                confirmPassword && confirmPassword !== password
                  ? "border-red-400"
                  : "border-[#D9D9D9]"
              }`}
            />
          </div>
          {confirmPassword && confirmPassword !== password && (
            <p className="mt-1.5 text-xs font-medium text-red-500">
              {t("passwordMismatch")}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !valid}
            className="btn-glow mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold uppercase tracking-wider text-white shadow-lg disabled:opacity-60"
            style={{ background: "#2563EB" }}
          >
            {loading ? (
              <>
                <RefreshIcon size={16} className="animate-spin" />
                {t("loading")}
              </>
            ) : (
              t("signUp")
            )}
          </button>

          {/* Switch */}
          <div className="mt-5 text-center text-sm text-[var(--neutral-text-secondary)]">
            {t("haveAccount")}{" "}
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="font-bold text-[#00518E] hover:underline"
            >
              {t("login")}
            </button>
          </div>
        </motion.form>
      </div>
    </div>
  );
}
