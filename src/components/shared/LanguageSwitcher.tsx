"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale } = useLanguage();
  const isEn = locale === "en";

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        "relative inline-grid h-8 shrink-0 grid-cols-2 items-center whitespace-nowrap rounded-full border border-border/70 bg-muted/50 p-0.5 backdrop-blur-sm select-none",
        className
      )}
    >
      {/* Sliding Active Pill */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0.5 left-0.5 h-[calc(100%-4px)] w-[calc(50%-2px)] rounded-full bg-background shadow-xs transition-transform duration-200 ease-out",
          isEn ? "translate-x-full" : "translate-x-0"
        )}
      />

      <button
        type="button"
        onClick={() => setLocale("vi")}
        aria-pressed={!isEn}
        className={cn(
          "relative z-10 cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors duration-200",
          !isEn
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        VI
      </button>
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={isEn}
        className={cn(
          "relative z-10 cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors duration-200",
          isEn
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        EN
      </button>
    </div>
  );
}
