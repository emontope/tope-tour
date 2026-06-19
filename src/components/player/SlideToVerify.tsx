"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon, ArrowRightIcon } from "@/components/icons";
import { useT } from "@/lib/store";

interface SlideToVerifyProps {
  onComplete: () => void;
  disabled?: boolean;
  /**
   * Validation function — called when the user reaches the swipe threshold.
   * Return { valid: true } to allow completion, or { valid: false, message } to block + shake.
   * If not provided, always valid.
   */
  validate?: () => { valid: boolean; message?: string };
  /** Called when validation fails (for parent to show toast / shake the form) */
  onValidationFail?: (message: string) => void;
}

export default function SlideToVerify({
  onComplete,
  disabled,
  validate,
  onValidationFail,
}: SlideToVerifyProps) {
  const t = useT();
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragX, setDragX] = useState(0);
  const [verified, setVerified] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [holdReady, setHoldReady] = useState(false); // 1s hold anti-misclick
  const [max, setMax] = useState(0);
  const startRef = useRef<number | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Compute max drag distance on mount / resize
  useEffect(() => {
    const compute = () => {
      if (!trackRef.current) return;
      const trackWidth = trackRef.current.clientWidth;
      setMax(Math.max(0, trackWidth - 48 - 8));
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  // 1-second hold before swipe activation (anti-misclick protection)
  const startHoldTimer = useCallback(() => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    setHoldReady(false);
    holdTimerRef.current = setTimeout(() => {
      setHoldReady(true);
    }, 1000);
  }, []);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldReady(false);
  }, []);

  const handleDown = useCallback(
    (clientX: number) => {
      if (verified || disabled) return;
      startRef.current = clientX;
      setDragging(true);
      startHoldTimer();
    },
    [verified, disabled, startHoldTimer]
  );

  const handleMove = useCallback(
    (clientX: number) => {
      if (verified || disabled || !dragging || startRef.current === null) return;
      const delta = clientX - startRef.current;
      const clamped = Math.max(0, Math.min(delta, max));
      setDragX(clamped);

      // Only allow completion if hold timer has elapsed (1s) AND validation passes
      if (max > 0 && clamped >= max * 0.92) {
        // Check hold requirement
        if (!holdReady) {
          // Reset position — user must hold for 1s first
          setDragX(0);
          return;
        }

        // Run validation
        if (validate) {
          const result = validate();
          if (!result.valid) {
            // Validation failed — trigger fail state + shake
            setFailed(true);
            setDragging(false);
            startRef.current = null;
            setDragX(0);
            if (onValidationFail) {
              onValidationFail(result.message || "Validation failed");
            }
            // Clear fail state after animation
            setTimeout(() => setFailed(false), 600);
            return;
          }
        }

        // Validation passed — complete
        setVerified(true);
        setDragging(false);
        startRef.current = null;
        setDragX(max);
        clearHoldTimer();
        setTimeout(() => onComplete(), 250);
      }
    },
    [verified, disabled, dragging, max, holdReady, validate, onValidationFail, onComplete, clearHoldTimer]
  );

  const handleUp = useCallback(() => {
    if (verified) return;
    setDragging(false);
    startRef.current = null;
    clearHoldTimer();
    if (dragX < max * 0.92) {
      setDragX(0);
    }
  }, [verified, dragX, max, clearHoldTimer]);

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    handleDown(e.clientX);
  };

  // Global pointer listeners so the drag continues outside the thumb
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      handleMove(e.clientX);
    };
    const up = () => handleUp();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [dragging, handleMove, handleUp]);

  // Cleanup hold timer on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    };
  }, []);

  const safeMax = max || 1;
  const progressWidth = `${(dragX / safeMax) * 100}%`;
  const ariaValue = verified ? 100 : Math.round((dragX / safeMax) * 100);

  // Determine track class based on state
  const trackClass = [
    "slide-track",
    verified ? "animate-success-glow" : "",
    failed ? "animate-fail-glow" : "",
  ].join(" ");

  return (
    <div
      ref={trackRef}
      className={trackClass}
      style={{
        borderColor: failed
          ? "rgba(220, 38, 38, 0.6)"
          : verified
            ? "rgba(34, 197, 94, 0.5)"
            : undefined,
      }}
      aria-label={t("depositFlow.step5")}
      role="slider"
      aria-valuenow={ariaValue}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {/* progress fill — green when verified, red when failed */}
      <div
        className="slide-progress"
        style={{
          width: progressWidth,
          background: verified
            ? "rgba(34, 197, 94, 0.3)"
            : failed
              ? "rgba(220, 38, 38, 0.3)"
              : undefined,
        }}
      />

      {/* hint text */}
      {!verified && !failed && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 pr-12 text-sm font-medium text-[var(--neutral-text-secondary)]">
          <span>
            {dragging && !holdReady
              ? t("holdToActivate")
              : t("depositFlow.step5")}
          </span>
          <ArrowRightIcon size={14} />
        </div>
      )}
      {verified && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 text-sm font-semibold text-green-600">
          <CheckIcon size={16} />
          {t("verified")}
        </div>
      )}
      {failed && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-xs font-semibold text-red-600">
          {t("swipeFailed")}
        </div>
      )}

      {/* thumb */}
      <div
        className="slide-thumb"
        style={{
          left: `4px`,
          transform: `translateX(${dragX}px)`,
          transition: dragging ? "none" : "transform 0.25s ease-out",
          opacity: disabled ? 0.5 : 1,
          background: verified
            ? "#22c55e"
            : failed
              ? "#dc2626"
              : undefined,
        }}
        onPointerDown={onPointerDown}
      >
        {verified ? <CheckIcon size={20} /> : failed ? <span className="text-xs font-bold">!</span> : <ArrowRightIcon size={20} />}
      </div>
    </div>
  );
}
