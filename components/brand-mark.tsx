import { siteConfig } from "@/lib/site-config";

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/logo.png"
        alt={`Logo ${siteConfig.name}`}
        width={compact ? 36 : 44}
        height={compact ? 36 : 44}
        className={`${
          compact ? "h-9 w-9" : "h-11 w-11"
        } shrink-0 object-contain`}
      />
      <span className="text-[15px] sm:text-base font-semibold tracking-tight text-ink">
        {siteConfig.name}
      </span>
    </span>
  );
}
