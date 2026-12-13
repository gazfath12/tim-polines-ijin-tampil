"use client";

import { useEffect, useState } from "react";
import type { PhanduExpression } from "@/types/phandu";

export function PhanduMascot({
  expression,
  size = 224,
  className = "",
  isSpeaking = false,
  mouthPulse = 0,
}: {
  expression: PhanduExpression;
  size?: number;
  className?: string;
  isSpeaking?: boolean;
  mouthPulse?: number;
}) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!isSpeaking) {
      setFrame(0);
      return;
    }
    const id = window.setInterval(() => {
      setFrame((prev) => (prev + 1) % 4);
    }, 130);
    return () => window.clearInterval(id);
  }, [isSpeaking]);

  const activeFrame = isSpeaking ? (frame + mouthPulse) % 4 : 0;

  return (
    <div
      className={`relative inline-block select-none transition-transform duration-150 ${
        isSpeaking ? "scale-[1.02]" : ""
      } ${className}`}
      style={{ width: size, maxWidth: "100%" }}
    >
      <img
        src="/images/phandu-mascot.png"
        alt={`Maskot Phandu (${expression})`}
        width={size}
        height={size}
        className="w-full h-auto object-contain block"
      />

      {/* Overlay mulut animasi sinkron TTS tepat di posisi mulut pada kanvas 714x714 */}
      {isSpeaking && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[53.5%] top-[58.2%] w-[16.5%] h-[10.5%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F25426] flex items-center justify-center"
        >
          <svg viewBox="0 0 60 36" className="w-full h-full">
            {activeFrame === 0 && (
              <ellipse cx="30" cy="18" rx="18" ry="6" fill="#1C2A39" />
            )}
            {activeFrame === 1 && (
              <>
                <ellipse cx="30" cy="18" rx="19" ry="11" fill="#1C2A39" />
                <ellipse cx="30" cy="24" rx="11" ry="5" fill="#EF6C6C" />
              </>
            )}
            {activeFrame === 2 && (
              <>
                <ellipse cx="30" cy="18" rx="21" ry="15" fill="#1C2A39" />
                <ellipse cx="30" cy="25" rx="12" ry="6" fill="#EF6C6C" />
              </>
            )}
            {activeFrame === 3 && (
              <>
                <ellipse cx="30" cy="18" rx="16" ry="9" fill="#1C2A39" />
                <ellipse cx="30" cy="23" rx="9" ry="4" fill="#EF6C6C" />
              </>
            )}
          </svg>
        </div>
      )}
    </div>
  );
}
