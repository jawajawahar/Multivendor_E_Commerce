import Link from "next/link";

interface LogoProps {
  href?: string;
  product?: string;
  inverted?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  sm: "w-9 h-9 sm:w-10 sm:h-10",
  md: "w-11 h-11 sm:w-12 sm:h-12",
  lg: "w-14 h-14 sm:w-16 sm:h-16",
  xl: "w-16 h-16 sm:w-20 sm:h-20",
};

export function Logo({ href = "/", product, inverted, size = "lg", className = "" }: LogoProps) {
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.lg;

  return (
    <Link
      href={href}
      className={`flex items-center gap-3 shrink-0 select-none group ${className}`}
      aria-label="Marketplace home"
    >
      <div
        className={`relative ${sizeClass} shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="Marketplace Logo"
          className="w-full h-full object-contain drop-shadow-sm scale-110"
        />
      </div>
      {product && (
        <span
          className={`text-[14px] font-semibold pl-3 ml-0.5 border-l ${
            inverted ? "text-white/80 border-white/20" : "text-ink-2 border-line-strong"
          }`}
        >
          {product}
        </span>
      )}
    </Link>
  );
}
