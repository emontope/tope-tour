"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { getThemeById } from "@/lib/themes";
import {
  SpiderManCharacter,
  LamboCharacter,
  GarouCharacter,
} from "@/components/icons";

export default function ThemeApplyOverlay() {
  const themeApplying = useAppStore((s) => s.themeApplying);
  const setThemeApplying = useAppStore((s) => s.setThemeApplying);

  useEffect(() => {
    if (!themeApplying) return;
    const t = setTimeout(() => {
      setThemeApplying(null);
    }, 5000);
    return () => clearTimeout(t);
  }, [themeApplying, setThemeApplying]);

  const meta = themeApplying ? getThemeById(themeApplying) : null;
  const isSpider = themeApplying === "spiderman";
  const isLambo = themeApplying === "lambo";
  const isGarou = themeApplying === "garou";

  return (
    <AnimatePresence>
      {meta && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${meta.colors.primary}, ${meta.colors.accent})`,
          }}
        >
          {/* Glass backdrop */}
          <div className="absolute inset-0 backdrop-blur-xl" />

          {/* Character animation */}
          {isSpider && (
            <div className="animate-spiderman-swing pointer-events-none absolute top-1/4 left-0">
              <SpiderManCharacter size={64} />
            </div>
          )}
          {isLambo && (
            <div className="animate-lambo-zoom pointer-events-none absolute top-1/2 left-0">
              <LamboCharacter size={120} />
            </div>
          )}
          {isGarou && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="animate-garou-entrance">
                <GarouCharacter size={140} />
              </div>
            </div>
          )}

          {/* Theme name */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="relative z-10 mb-8 text-center"
          >
            <div className="text-xs font-bold uppercase tracking-[0.3em] text-white/70">
              Applying Theme
            </div>
            <div className="mt-2 text-3xl font-black tracking-tight text-white drop-shadow-lg">
              {meta.name}
            </div>
          </motion.div>

          {/* Loading bar at bottom */}
          <div className="absolute bottom-0 left-0 right-0 p-8">
            <div className="mx-auto max-w-sm">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div className="animate-loading-fill h-full rounded-full bg-white" />
              </div>
              <p className="mt-3 text-center text-xs font-medium text-white/70">
                Please wait...
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
