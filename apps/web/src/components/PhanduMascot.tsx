import type { PhanduExpression } from "@/types/phandu";

interface PhanduMascotProps {
  expression?: PhanduExpression;
  size?: number;
}

export function PhanduMascot({
  expression = "informing",
  size = 144,
}: PhanduMascotProps) {
  const auraColor =
    expression === "critical" || expression === "alert"
      ? "#DC2626"
      : expression === "relieved"
        ? "#16A34A"
        : "#14B8A6";

  const auraOpacity = expression === "critical" ? 0.22 : 0.12;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="60" cy="68" r="44" fill={auraColor} fillOpacity={auraOpacity} />
      <circle
        cx="60"
        cy="68"
        r="34"
        fill="#FFFFFF"
        stroke="#0F2A4A"
        strokeWidth="3.5"
      />
      {expression === "informing" || expression === "guiding" ? (
        <circle
          cx="96"
          cy="62"
          r="8"
          fill="#FFFFFF"
          stroke="#0F2A4A"
          strokeWidth="3"
        />
      ) : null}
      <path
        d="M35 88C42 95 78 95 85 88"
        stroke="#14B8A6"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M30 48C30 30 43 18 60 18C77 18 90 30 90 48H30Z"
        fill="#F97316"
        stroke="#0F2A4A"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect
        x="24"
        y="45"
        width="72"
        height="8"
        rx="4"
        fill="#EA580C"
        stroke="#0F2A4A"
        strokeWidth="3"
      />
      <rect x="54" y="25" width="12" height="10" rx="3" fill="#FFFFFF" />
      <path
        d="M60 27V33M57 30H63"
        stroke="#0F2A4A"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {expression === "relieved" ? (
        <>
          <path
            d="M40 65C42.5 59.5 51.5 59.5 54 65"
            stroke="#0F172A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M66 65C68.5 59.5 77.5 59.5 80 65"
            stroke="#0F172A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M51 75C54.5 79.5 65.5 79.5 69 75"
            stroke="#0F172A"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : expression === "critical" || expression === "alert" ? (
        <>
          <path
            d="M40 56L53 60M80 56L67 60"
            stroke="#0F172A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="47" cy="65" r="5.5" fill="#0F172A" />
          <circle cx="45.5" cy="63.5" r="1.8" fill="#FFFFFF" />
          <circle cx="73" cy="65" r="5.5" fill="#0F172A" />
          <circle cx="71.5" cy="63.5" r="1.8" fill="#FFFFFF" />
          <ellipse
            cx="60"
            cy="79"
            rx="6"
            ry="5"
            fill="#DC2626"
            stroke="#0F172A"
            strokeWidth="2.5"
          />
        </>
      ) : (
        <>
          <circle cx="47" cy="63" r="5.5" fill="#0F172A" />
          <circle cx="45.2" cy="61.2" r="2" fill="#FFFFFF" />
          <circle cx="73" cy="63" r="5.5" fill="#0F172A" />
          <circle cx="71.2" cy="61.2" r="2" fill="#FFFFFF" />
          <ellipse
            cx="38"
            cy="71"
            rx="4.5"
            ry="2.8"
            fill="#F97316"
            fillOpacity="0.28"
          />
          <ellipse
            cx="82"
            cy="71"
            rx="4.5"
            ry="2.8"
            fill="#F97316"
            fillOpacity="0.28"
          />
          <path
            d="M51 74C54 78.5 66 78.5 69 74"
            stroke="#0F172A"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
