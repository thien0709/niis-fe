"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const { locale } = useLanguage();
  const isEn = locale === "en";

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition || prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      document.documentElement.classList.toggle("dark", nextTheme === "dark");
      setTheme(nextTheme);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 420,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    });
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={handleToggle}
      aria-label={
        isEn ? "Toggle light/dark theme" : "Chuyển đổi giao diện sáng/tối"
      }
      title={isEn ? "Toggle theme" : "Chuyển đổi giao diện"}
      className={cn(
        "relative shrink-0 rounded-full text-muted-foreground transition-all duration-200 hover:bg-accent hover:text-foreground active:scale-90",
        className
      )}
    >
      <Sun
        className="size-[1.05rem] scale-100 rotate-0 opacity-100 transition-all duration-300 ease-out dark:scale-0 dark:-rotate-90 dark:opacity-0"
        aria-hidden="true"
      />
      <Moon
        className="absolute size-[1.05rem] scale-0 rotate-90 opacity-0 transition-all duration-300 ease-out dark:scale-100 dark:rotate-0 dark:opacity-100"
        aria-hidden="true"
      />
      <span className="sr-only">
        {isEn ? "Toggle light/dark theme" : "Chuyển đổi giao diện sáng/tối"}
      </span>
    </Button>
  );
}
