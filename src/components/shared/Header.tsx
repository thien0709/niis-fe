"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import {
  Bookmark,
  BookOpen,
  FileText,
  FolderKanban,
  Github,
  Home,
  Info,
  LogOut,
  Menu,
  PenSquare,
  Shield,
  User,
  X,
} from "lucide-react";

import { useAuth } from "@/components/providers/AuthProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", key: "home", mobileOnly: true, icon: Home },
  { href: "/blog", key: "blog", mobileOnly: false, icon: BookOpen },
  { href: "/category", key: "category", mobileOnly: false, icon: FolderKanban },
  { href: "/about", key: "about", mobileOnly: false, icon: Info },
] as const;

function getUserInitials(displayName: string | null, username: string): string {
  const source = (displayName || username).trim();
  if (!source) return "U";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Header() {
  const pathname = usePathname();
  const { user, isAdmin, logout } = useAuth();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, startLogout] = useTransition();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    startLogout(async () => {
      await logout();
    });
  };

  return (
    <header className="fixed top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex h-14 items-center justify-between gap-2 px-4">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tighter text-foreground sm:text-xl"
        >
          niis<span className="text-muted-foreground">.is-a.dev</span>
        </Link>

        <nav className="flex shrink-0 items-center gap-1.5 md:gap-3">
          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.filter((item) => !item.mobileOnly).map((item) => {
              const active = isActive(item.href);
              return (
                <Button
                  key={item.href}
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "rounded-full transition-colors",
                    active
                      ? "bg-accent font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  asChild
                >
                  <Link href={item.href}>{t.nav[item.key]}</Link>
                </Button>
              );
            })}
          </div>

          <div
            className="hidden h-4 w-px shrink-0 bg-border/70 md:block"
            aria-hidden="true"
          />

          <div className="flex shrink-0 items-center gap-1.5">
            <LanguageSwitcher />
            <ThemeToggle />

            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden shrink-0 rounded-full text-muted-foreground hover:text-foreground md:inline-flex"
              asChild
            >
              <Link
                href="https://github.com/thien0709"
                target="_blank"
                rel="noreferrer"
              >
                <Github className="size-4" />
                <span className="sr-only">GitHub</span>
              </Link>
            </Button>
          </div>

          <div className="h-4 w-px bg-border/70" aria-hidden="true" />

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-2 rounded-full border border-transparent px-1.5 sm:pr-2.5 hover:border-border/60"
                  aria-label={t.nav.accountMenu}
                >
                  <Avatar size="sm">
                    {user.avatar_url && (
                      <AvatarImage
                        src={user.avatar_url}
                        alt={user.display_name || user.username}
                        className="object-cover"
                      />
                    )}
                    <AvatarFallback className="text-[11px] font-semibold">
                      {getUserInitials(user.display_name, user.username)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-28 truncate text-xs font-medium lg:inline">
                    {user.display_name || user.username}
                  </span>
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium leading-none">
                        {user.display_name || user.username}
                      </p>
                      <Badge
                        variant={isAdmin ? "default" : "secondary"}
                        className="px-1.5 py-0 text-[10px] uppercase"
                      >
                        {isAdmin && <Shield className="mr-0.5 size-2.5" />}
                        {user.role}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      @{user.username}
                    </p>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  <DropdownMenuItem asChild>
                    <Link href="/blog/new" className="cursor-pointer">
                      <PenSquare className="size-4" />
                      {t.nav.newPost}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/blog/me" className="cursor-pointer">
                      <FileText className="size-4" />
                      {t.nav.myPosts}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/blog/saved" className="cursor-pointer">
                      <Bookmark className="size-4" />
                      {t.nav.savedPosts}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="cursor-pointer">
                      <User className="size-4" />
                      {t.nav.profile}
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  variant="destructive"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="cursor-pointer"
                >
                  <LogOut className="size-4" />
                  {isLoggingOut ? t.nav.loggingOut : t.nav.logout}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full px-3 text-muted-foreground hover:text-foreground"
                asChild
              >
                <Link href="/auth/login">{t.nav.login}</Link>
              </Button>
              <Button
                size="sm"
                className="hidden rounded-full px-4 shadow-xs hover:shadow-sm md:inline-flex"
                asChild
              >
                <Link href="/auth/register">{t.nav.register}</Link>
              </Button>
            </div>
          )}

          {/* Mobile Hamburger Menu Button */}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="shrink-0 rounded-full text-muted-foreground hover:text-foreground md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="size-4" />
            ) : (
              <Menu className="size-4" />
            )}
          </Button>
        </nav>
      </div>

      {/* Mobile Dropdown Navigation Panel */}
      {mobileMenuOpen && (
        <div className="border-t border-border/70 bg-background/95 px-4 py-3 shadow-lg backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-150 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map(({ href, key, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  <span>{t.nav[key]}</span>
                </Link>
              );
            })}

            <a
              href="https://github.com/thien0709"
              target="_blank"
              rel="noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
            >
              <Github className="size-4" />
              <span>GitHub</span>
            </a>
          </div>

          {!user && (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/60 pt-3">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                asChild
                onClick={() => setMobileMenuOpen(false)}
              >
                <Link href="/auth/login">{t.nav.login}</Link>
              </Button>
              <Button
                size="sm"
                className="rounded-full"
                asChild
                onClick={() => setMobileMenuOpen(false)}
              >
                <Link href="/auth/register">{t.nav.register}</Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
