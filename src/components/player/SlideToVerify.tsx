"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon, ArrowRightIcon } from "@/components/icons";
import { useT } from "@/lib/store";

interface SlideToVerifyProps {
  onComplete: () => void;
  disabled?: boolean;
}

export default function SlideToVerify({
  onComplete,
  disabled,
}: SlideToVerifyProps) {
  const t = useT();
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragX, setDragX] = useState(0);
  const [verified, setVerified] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [max, setMax] = useState(0);
  const startRef = useRef<number | null>(null);

  // Compute max drag distance on mount / resize
  useEffect(() => {
    const compute = () => {
      if (!trackRef.current) return;
      const trackWidth = trackRef.current.clientWidth;
      // thumb is 48px wide, with 4px padding on each side
      setMax(Math.max(0, trackWidth - 48 - 8));
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  const handleDown = useCallback(
    (clientX: number) => {
      if (verified || disabled) return;
      startRef.current = clientX;
      setDragging(true);
    },
    [verified, disabled]
  );

  const handleMove = useCallback(
    (clientX: number) => {
      if (verified || disabled || !dragging || startRef.current === null) return;
      const delta = clientX - startRef.current;
      const clamped = Math.max(0, Math.min(delta, max));
      setDragX(clamped);
      if (max > 0 && clamped >= max * 0.92) {
        setVerified(true);
        setDragging(false);
        startRef.current = null;
        setDragX(max);
        setTimeout(() => onComplete(), 250);
      }
    },
    [verified, disabled, dragging, max, onComplete]
  );

  const handleUp = useCallback(() => {
    if (verified) return;
    setDragging(false);
    startRef.current = null;
    if (dragX < max * 0.92) {
      setDragX(0);
    }
  }, [verified, dragX, max]);

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    handleDown(e.clientX);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    handleMove(e.clientX);
  };
  const onPointerUp = () => handleUp();

  // Global pointer listeners so the drag continues outside the thumb
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => handleMove(e.clientX);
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

  const safeMax = max || 1;
  const progressWidth = `${(dragX / safeMax) * 100}%`;
  const ariaValue = verified ? 100 : Math.round((dragX / safeMax) * 100);

  return (
    <div
      ref={trackRef}
      className={`slide-track ${verified ? "opacity-70" : ""}`}
      aria-label={t("depositFlow.step5")}
      role="slider"
      aria-valuenow={ariaValue}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {/* progress fill */}
      <div className="slide-progress" style={{ width: progressWidth }} />

      {/* hint text */}
      {!verified && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 pr-12 text-sm font-medium text-[var(--theme-subtext)]">
          <span>{t("depositFlow.step5")}</span>
          <ArrowRightIcon size={14} />
        </div>
      )}
      {verified && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-semibold text-[var(--theme-primary)]">
          {t("verified")}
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
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        {verified ? <CheckIcon size={20} /> : <ArrowRightIcon size={20} />}
      </div>
    </div>
  );
}
