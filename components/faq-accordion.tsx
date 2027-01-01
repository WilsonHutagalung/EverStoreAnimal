"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FaqItem {
  q: string;
  a: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-ink/12 rounded-2xl border border-ink/14 bg-paper overflow-hidden">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-cream/60 transition-colors"
            >
              <span className="text-sm sm:text-[15px] font-semibold text-ink">{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-moss transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-5 text-sm leading-relaxed text-ink-muted">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
