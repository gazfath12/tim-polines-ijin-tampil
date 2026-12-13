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
        : "#F97316";

  const auraOpacity = expression === "critical" ? 0.2 : 0.12;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="60" cy="64" r="46" fill={auraColor} fillOpacity={auraOpacity} />

      {/* Left & Right Arms */}
      <path
        d="M36 72C26 70 22 62 24 55"
        stroke="#0F2A4A"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="24" cy="53" r="4" fill="#FFEDD5" stroke="#0F2A4A" strokeWidth="2.5" />
      <path
        d="M84 72C94 68 98 58 95 50"
        stroke="#0F2A4A"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="95" cy="48" r="4.5" fill="#FFEDD5" stroke="#0F2A4A" strokeWidth="2.5" />

      {/* Boots */}
      <ellipse cx="48" cy="102" rx="7" ry="4.5" fill="#0F2A4A" />
      <ellipse cx="72" cy="102" rx="7" ry="4.5" fill="#0F2A4A" />

      {/* Orange Volcano Body */}
      <path
        d="M42 40L28 92C27 96 31 99 36 99H84C89 99 93 96 92 92L78 40H42Z"
        fill="#F97316"
        stroke="#0F2A4A"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Belly highlight */}
      <path
        d="M46 58L38 92H82L74 58H46Z"
        fill="#FB923C"
        fillOpacity="0.45"
      />

      {/* White Safety Helmet */}
      <path
        d="M36 42C36 26 46 17 60 17C74 17 84 26 84 42H36Z"
        fill="#FFFFFF"
        stroke="#0F2A4A"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect
        x="30"
        y="39"
        width="60"
        height="7"
        rx="3.5"
        fill="#F1F5F9"
        stroke="#0F2A4A"
        strokeWidth="3"
      />
      {/* Orange Badge on Helmet */}
      <path d="M60 23L65 33H55L60 23Z" fill="#F97316" />

      {/* Eyes & Mouth by Expression */}
      {expression === "relieved" ? (
        <>
          <path
            d="M45 62C47 57 53 57 55 62"
            stroke="#0F172A"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M65 62C67 57 73 57 75 62"
            stroke="#0F172A"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M52 72C55 77 65 77 68 72"
            stroke="#0F172A"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : expression === "critical" || expression === "alert" ? (
        <>
          <path
            d="M43 54L54 57M77 54L66 57"
            stroke="#0F172A"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="49" cy="63" r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <circle cx="49" cy="63" r="2.5" fill="#0F172A" />
          <circle cx="71" cy="63" r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <circle cx="71" cy="63" r="2.5" fill="#0F172A" />
          <ellipse
            cx="60"
            cy="76"
            rx="5.5"
            ry="4.5"
            fill="#7F1D1D"
            stroke="#0F172A"
            strokeWidth="2.5"
          />
        </>
      ) : (
        <>
          <circle cx="49" cy="61" r="5.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <circle cx="49.5" cy="61" r="2.8" fill="#0F172A" />
          <circle cx="48" cy="59.5" r="1" fill="#FFFFFF" />
          <circle cx="71" cy="61" r="5.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <circle cx="70.5" cy="61" r="2.8" fill="#0F172A" />
          <circle cx="69" cy="59.5" r="1" fill="#FFFFFF" />
          <path
            d="M52 72C55 76.5 65 76.5 68 72"
            stroke="#0F172A"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
