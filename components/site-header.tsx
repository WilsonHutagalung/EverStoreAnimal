import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUserProfile } from "@/lib/data/repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BrandMark } from "./brand-mark";
import { SiteHeaderClient } from "./site-header-client";

async function SiteHeaderLoader() {
  const user = await getCurrentUserProfile();
  return <SiteHeaderClient user={user} demoMode={!isSupabaseConfigured()} />;
}

function SiteHeaderFallback() {
  return (
    <header className="sticky top-0 z-40 bg-cream/92 backdrop-blur-md border-b border-ink/12">
      <div className="relative mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-10">
        <Link href="/" className="rounded-lg shrink-0">
          <BrandMark />
        </Link>
        <div className="hidden md:flex items-center gap-2 md:absolute md:left-1/2 md:-translate-x-1/2">
          <span className="h-9 w-20 rounded-full bg-paper-dark/60" />
          <span className="h-9 w-20 rounded-full bg-paper-dark/60" />
          <span className="h-9 w-20 rounded-full bg-paper-dark/60" />
        </div>
        <span className="h-9 w-20 rounded-full bg-moss/20" />
      </div>
    </header>
  );
}

export function SiteHeader() {
  return (
    <Suspense fallback={<SiteHeaderFallback />}>
      <SiteHeaderLoader />
    </Suspense>
  );
}
