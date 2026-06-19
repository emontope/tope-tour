"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import SplashScreen from "@/components/player/SplashScreen";
import LoginScreen from "@/components/player/LoginScreen";
import RegisterScreen from "@/components/player/RegisterScreen";
import PlayerApp from "@/components/player/PlayerApp";
import AdminApp from "@/components/admin/AdminApp";
import ThemeApplyOverlay from "@/components/player/ThemeApplyOverlay";

type AuthView = "login" | "register";

export default function Home() {
  const user = useAppStore((s) => s.user);
  const splashDone = useAppStore((s) => s.splashDone);
  const setSplashDone = useAppStore((s) => s.setSplashDone);
  const themeApplying = useAppStore((s) => s.themeApplying);

  const [authView, setAuthView] = useState<AuthView>("login");

  // Prevent body scroll bounce on iOS
  useEffect(() => {
    document.body.style.overscrollBehavior = "none";
  }, []);

  // Show splash first
  if (!splashDone) {
    return <SplashScreen onDone={() => setSplashDone(true)} />;
  }

  // Theme apply overlay (shown during theme transition)
  const showOverlay = themeApplying !== null;

  // Not logged in → auth screens
  if (!user) {
    return (
      <>
        {showOverlay && <ThemeApplyOverlay />}
        <main className="min-h-screen w-full flex items-center justify-center">
          {authView === "login" ? (
            <LoginScreen onSwitchToRegister={() => setAuthView("register")} />
          ) : (
            <RegisterScreen onSwitchToLogin={() => setAuthView("login")} />
          )}
        </main>
      </>
    );
  }

  // Banned user → force logout screen with message
  if (user.banned) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center p-6">
        <div className="glass-strong p-8 max-w-md text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-3">Account Banned</h1>
          <p className="text-muted-foreground mb-2">
            Your account has been banned.
          </p>
          {user.banReason && (
            <p className="text-sm text-muted-foreground mb-4">
              Reason: {user.banReason}
            </p>
          )}
          <button
            className="mt-4 px-6 py-2 rounded-lg bg-red-600 text-white font-medium"
            onClick={() => useAppStore.getState().logout()}
          >
            Back to Login
          </button>
        </div>
      </main>
    );
  }

  // Role-based routing
  const isAdmin = ["moderator", "admin", "superadmin"].includes(user.role);

  return (
    <>
      {showOverlay && <ThemeApplyOverlay />}
      {isAdmin ? <AdminApp /> : <PlayerApp />}
    </>
  );
}
