"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore, useT } from "@/lib/store";

interface SplashScreenProps {
  onDone: () => void;
}

export default function SplashScreen({ onDone }: SplashScreenProps) {
  const t = useT();
  const [show, setShow] = useState(true);
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setShow(false), 1500);
    const doneTimer = setTimeout(() => onDone(), 2000);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
          style={{
            background:
              theme === "neon"
                ? "radial-gradient(circle at 50% 40%, #1A0F2E 0%, #0F0F0F 70%)"
                : theme === "spiderman"
                  ? "radial-gradient(circle at 30% 30%, #2A0F0F 0%, #1A0808 70%)"
                  : theme === "garou"
                    ? "radial-gradient(circle at 50% 40%, #11112E 0%, #06061a 70%)"
                    : theme === "ocean"
                      ? "linear-gradient(135deg, #E0F7FA 0%, #0066CC 100%)"
                      : theme === "lambo"
                        ? "linear-gradient(135deg, #FFF0F6 0%, #FF6FB5 100%)"
                        : "linear-gradient(135deg, #1A1A1A 0%, #7D0D0D 100%)",
          }}
        >
          {/* Decorative glow blobs */}
          <div
            className="pointer-events-none absolute -top-20 -left-20 h-72 w-72 rounded-full opacity-30 blur-3xl"
            style={{ background: "var(--theme-primary)" }}
          />
          <div
            className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full opacity-20 blur-3xl"
            style={{ background: "var(--theme-accent)" }}
          />

          {/* Logo */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="relative z-10 mb-6"
          >
            <div className="animate-logo-spin flex h-24 w-24 items-center justify-center rounded-3xl bg-white/10 backdrop-blur-xl ring-2 ring-white/30 shadow-2xl">
              <svg
                width="56"
                height="56"
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="splashLogoGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#DC2626" />
                    <stop offset="100%" stopColor="#7D0D0D" />
                  </linearGradient>
                </defs>
                <path
                  d="M32 6 L48 16 L48 36 L32 46 L16 36 L16 16 Z"
                  fill="url(#splashLogoGrad)"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <text
                  x="32"
                  y="34"
                  textAnchor="middle"
                  fontSize="18"
                  fontWeight="900"
                  fill="#FFFFFF"
                  fontFamily="system-ui, sans-serif"
                >
                  TT
                </text>
              </svg>
            </div>
          </motion.div>

          {/* Title */}
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="relative z-10 text-center text-3xl font-black tracking-[0.2em] text-white drop-shadow-lg sm:text-4xl"
          >
            TOPE TOUR
          </motion.h1>

          {/* Tagline */}
          <motion.p
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.7, duration: 0.5 }}
            className="relative z-10 mt-2 text-center text-xs font-medium tracking-[0.3em] text-white/70 sm:text-sm"
          >
            {t("tagline").toUpperCase()}
          </motion.p>

          {/* Loading dots */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 0.3 }}
            className="relative z-10 mt-10 flex gap-1.5"
          >
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="block h-2 w-2 rounded-full bg-white/70"
                animate={{
                  scale: [1, 1.4, 1],
                  opacity: [0.4, 1, 0.4],
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  delay: i * 0.15,
                }}
              />
            ))}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
