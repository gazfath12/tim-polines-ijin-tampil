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
    </div>
  );
}
