"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useAppStore, useT } from "@/lib/store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { AtSignIcon, LockIcon, RefreshIcon } from "@/components/icons";
import type { SafeUser } from "@/lib/types";

interface LoginScreenProps {
  onSwitchToRegister: () => void;
}

export default function LoginScreen({ onSwitchToRegister }: LoginScreenProps) {
  const t = useT();
  const { toast } = useToast();
  const setUser = useAppStore((s) => s.setUser);
  const setSplashDone = useAppStore((s) => s.setSplashDone);

  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const res = await api.post("/api/auth/login", {
        emailOrUsername: emailOrUsername.trim(),
        password,
      });
      setUser(res.user as SafeUser, res.token as string);
      toast({ title: "Welcome back!", description: res.user?.name });
      setSplashDone(true);
    } catch (err: any) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      toast({
        title: t("error"),
        description: err?.message || t("invalidCredentials"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-transparent">
      {/* Decorative corner circles */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-40"
        style={{ background: "#D9D9D9" }}
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full opacity-30"
        style={{ background: "#D9D9D9" }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col px-6 pb-10 pt-12">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl shadow-lg"
        >
          <img
            src="/logo.png"
            alt="Tope Tour"
            className="h-full w-full object-cover"
          />
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center text-[32px] font-black leading-tight tracking-tight"
          style={{ color: "var(--neutral-text)" }}
        >
          {t("signIn")}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-1 text-center text-sm text-[var(--neutral-text-secondary)]"
        >
          {t("welcomeBack")}
        </motion.p>

        {/* Glass card */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className={`glass-neutral animate-card-slide-up mt-8 rounded-2xl p-6 ${shake ? "animate-shake" : ""}`}
        >
          {/* Email/username */}
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("emailOrUsername")}
          </label>
          <div className="relative">
            <AtSignIcon
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--neutral-text-secondary)]"
            />
            <Input
              type="text"
              autoComplete="username"
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              placeholder="you@example.com"
              required
              className="h-12 rounded-xl bg-white pl-10 text-base"
            />
          </div>

          {/* Password */}
          <label className="mb-1.5 mt-5 block text-xs font-semibold uppercase tracking-wider text-[var(--neutral-text-secondary)]">
            {t("password")}
          </label>
          <div className="relative">
            <LockIcon
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--neutral-text-secondary)]"
            />
            <Input
              type={showPwd ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="h-12 rounded-xl bg-white pl-10 pr-12 text-base"
            />
            <button
              type="button"
              onClick={() => setShowPwd((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#2563EB]"
              tabIndex={-1}
            >
              {showPwd ? "HIDE" : "SHOW"}
            </button>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="btn-glow mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold uppercase tracking-wider text-white shadow-lg disabled:opacity-70"
            style={{ background: "#2563EB" }}
          >
            {loading ? (
              <>
                <RefreshIcon size={16} className="animate-spin" />
                {t("loading")}
              </>
            ) : (
              t("signIn")
            )}
          </button>

          {/* Switch */}
          <div className="mt-5 text-center text-sm text-[var(--neutral-text-secondary)]">
            {t("noAccount")}{" "}
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="font-bold text-[#2563EB] hover:underline"
            >
              {t("register")}
            </button>
          </div>
        </motion.form>
      </div>
    </div>
  );
}
