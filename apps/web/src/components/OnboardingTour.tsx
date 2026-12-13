"use client";

import { useEffect, useLayoutEffect, useState } from "react";

export interface TourStep {
  target: React.RefObject<HTMLElement | null>;
  title: string;
  text: string;
  showMascot?: boolean;
  roundedFull?: boolean;
}

interface OnboardingTourProps {
  steps: TourStep[];
  storageKey: string;
  onComplete?: () => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function OnboardingTour({
  steps,
  storageKey,
  onComplete,
}: OnboardingTourProps) {
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 0, left: 16, width: 320 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = window.localStorage.getItem(storageKey);
    queueMicrotask(() => {
      if (seen !== "1") {
        setOpen(true);
      } else {
        onComplete?.();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  // Kunci scroll halaman saat tour aktif
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const currentStep = steps[stepIndex];

  const measure = () => {
    const el = currentStep?.target.current;
    if (!el) return;

    const r = el.getBoundingClientRect();
    const pad = 6;
    const spotlight: Rect = {
      top: Math.max(4, r.top - pad),
      left: Math.max(4, r.left - pad),
      width: r.width + pad * 2,
      height: r.height + pad * 2,
    };
    setRect(spotlight);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardWidth = Math.min(340, vw - 32);
    const estHeight = currentStep.showMascot ? 230 : 190;

    // Tempatkan di bawah target jika muat, kalau tidak di atas target
    let top = spotlight.top + spotlight.height + 14;
    if (top + estHeight > vh - 16) {
      top = Math.max(16, spotlight.top - estHeight - 14);
    }

    let left = spotlight.left + spotlight.width / 2 - cardWidth / 2;
    left = Math.max(16, Math.min(left, vw - cardWidth - 16));

    setTooltipPos({ top, left, width: cardWidth });
  };

  useLayoutEffect(() => {
    if (!open) return;
    const el = currentStep?.target.current;
    if (el) {
      el.scrollIntoView({ behavior: "auto", block: "center" });
    }
    const raf = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, stepIndex]);

  function finishTour() {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, "1");
    }
    setOpen(false);
    onComplete?.();
  }

  function handleNext() {
    if (stepIndex < steps.length - 1) {
      setStepIndex((i) => i + 1);
    } else {
      finishTour();
    }
  }

  if (!open || !currentStep) return null;

  const isLast = stepIndex === steps.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentStep.title}
      className="fixed inset-0 z-[100]"
    >
      {/* Blocker klik di seluruh layar */}
      <div className="fixed inset-0" aria-hidden="true" />

      {/* Spotlight cutout dengan bayangan gelap 70% dan garis tepi oranye #F26B1D */}
      {rect && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none transition-all duration-200"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            borderRadius: currentStep.roundedFull ? "999px" : "20px",
            border: "2px solid #F26B1D",
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.70)",
          }}
        />
      )}

      {/* White Tooltip Card */}
      <div
        className="fixed z-[101] rounded-[20px] bg-light-surface p-5 shadow-2xl border border-light-outline-variant flex flex-col gap-3 transition-all duration-200"
        style={{
          top: tooltipPos.top,
          left: tooltipPos.left,
          width: tooltipPos.width,
        }}
      >
        <div className="flex items-start gap-3">
          {currentStep.showMascot && (
            <img
              src="/images/phandu-mascot.png"
              alt="Phandu"
              className="w-12 h-12 object-contain shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-light-on-surface">
                {currentStep.title}
              </h2>
              <span className="text-xs font-bold text-light-on-surface-variant shrink-0 tabular-nums">
                {stepIndex + 1}/{steps.length}
              </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-light-on-surface-variant text-pretty">
              {currentStep.text}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={finishTour}
            className="text-xs font-semibold text-light-on-surface-variant hover:underline px-1 py-1"
          >
            Lewati
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="min-h-10 px-5 py-2 rounded-full bg-light-primary text-light-on-primary text-sm font-bold hover:opacity-90 active:scale-95 transition-transform"
          >
            {isLast ? "Mulai" : "Mengerti"}
          </button>
        </div>
      </div>
    </div>
  );
}
