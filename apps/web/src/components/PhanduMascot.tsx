import type { PhanduExpression } from "@/types/phandu";

export function PhanduMascot({
  expression,
  size = 224,
  className = "",
}: {
  expression: PhanduExpression;
  size?: number;
  className?: string;
}) {
  return (
    <img
      src="/images/phandu-mascot.png"
      alt={`Maskot Phandu (${expression})`}
      width={size}
      height={size}
      className={`h-auto object-contain select-none ${className}`}
    />
  );
}
