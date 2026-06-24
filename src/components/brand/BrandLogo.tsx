import Image from "next/image";
import Link from "next/link";
import { BRAND_LOGO_PATH } from "@/lib/brand/tokens";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  showWordmark?: boolean;
  subtitle?: string;
  size?: "sm" | "nav" | "md";
  href?: string;
  className?: string;
  inverted?: boolean;
};

const sizes = {
  sm: { img: 32, text: "text-sm", sub: "text-[0.65em]" },
  nav: { img: 40, text: "text-base", sub: "text-[0.65em]" },
  md: { img: 48, text: "text-lg", sub: "text-[0.65em]" },
};

export function BrandLogo({
  showWordmark = true,
  subtitle,
  size = "nav",
  href = "/",
  className,
  inverted = false,
}: BrandLogoProps) {
  const s = sizes[size];

  const content = (
    <>
      <Image
        src={BRAND_LOGO_PATH}
        alt="CrewPlay"
        width={s.img}
        height={s.img}
        className="shrink-0 object-contain"
        style={{ width: s.img, height: s.img }}
        priority
      />
      {showWordmark && (
        <div className="min-w-0">
          <p
            className={cn(
              "font-bold leading-tight tracking-tight",
              s.text,
              inverted ? "text-white" : "text-brand-900"
            )}
          >
            CrewPlay
          </p>
          {subtitle && (
            <p
              className={cn(
                "font-medium leading-tight",
                s.sub,
                inverted ? "text-brand-200" : "text-brand-600"
              )}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </>
  );

  const wrapClass = cn("flex items-center gap-2.5", className);

  if (!href) {
    return <div className={wrapClass}>{content}</div>;
  }

  return (
    <Link href={href} className={wrapClass}>
      {content}
    </Link>
  );
}

export function BrandLogoMark({
  size = 40,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={BRAND_LOGO_PATH}
      alt="CrewPlay"
      width={size}
      height={size}
      className={cn("object-contain", className)}
      style={{ width: size, height: size }}
      priority
    />
  );
}
