"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  FileText,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Monitor,
  Moon,
  Settings,
  Sparkles,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useWorkspace } from "@/components/workspace-provider";
import type { WorkspacePreferences } from "@/types/workspace";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/events", label: "Calendar", icon: Calendar },
  { href: "/chat", label: "AI Assistant", icon: MessageSquare },
  { href: "/settings", label: "Settings", icon: Settings },
];

const NEXT_THEME: Record<
  WorkspacePreferences["theme"],
  WorkspacePreferences["theme"]
> = {
  light: "dark",
  dark: "system",
  system: "light",
};

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5 px-2 py-2">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Sparkles className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="font-bold text-sm tracking-tight leading-none">
          Expert Assistant
        </div>
        <div className="text-[11px] text-muted-foreground mt-0.5">
          GDG on Campus VCET
        </div>
      </div>
    </div>
  );
}

function NavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                : "text-muted-foreground font-medium hover:bg-muted/70 hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, preferences, updatePreferences } = useWorkspace();

  const currentTitle =
    navItems.find((item) => item.href === pathname)?.label ??
    (pathname === "/auth" ? "Account" : "Workspace");

  const ThemeIcon =
    preferences.theme === "dark"
      ? Moon
      : preferences.theme === "light"
        ? Sun
        : Monitor;

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <aside className="hidden md:flex w-64 shrink-0 flex-col justify-between border-r border-sidebar-border bg-sidebar p-4">
        <div className="space-y-5">
          <BrandMark />
          <NavLinks pathname={pathname} />
        </div>

        <Link
          href="/auth"
          className="flex items-center gap-2.5 rounded-xl border bg-card p-2.5 text-xs transition-colors hover:bg-accent/50"
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
            {user ? getInitials(user.full_name) : "?"}
          </div>
          <div className="min-w-0">
            <div className="font-medium truncate">
              {user ? user.full_name : "Not signed in"}
            </div>
            <div className="text-muted-foreground truncate">
              {user ? user.email : "Sign in to sync"}
            </div>
          </div>
        </Link>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 border-b bg-background/80 backdrop-blur-md px-4 md:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="md:hidden shrink-0"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-64 p-4 bg-sidebar text-sidebar-foreground"
              >
                <SheetHeader className="p-0 mb-4">
                  <SheetTitle className="text-left">
                    <BrandMark />
                  </SheetTitle>
                </SheetHeader>
                <NavLinks
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />
              </SheetContent>
            </Sheet>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-sm truncate">
                {currentTitle}
              </span>
              <span className="hidden sm:inline text-xs text-muted-foreground">
                · Personal Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() =>
                void updatePreferences({ theme: NEXT_THEME[preferences.theme] })
              }
              title={`Theme: ${preferences.theme} (click to switch)`}
              aria-label={`Theme: ${preferences.theme}`}
            >
              <ThemeIcon className="h-4 w-4" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/auth" />}
            >
              {user ? (
                <>
                  <span className="size-4 rounded-full bg-primary/15 text-primary text-[10px] font-bold inline-flex items-center justify-center mr-1">
                    {getInitials(user.full_name)}
                  </span>
                  <span className="hidden sm:inline">{user.full_name}</span>
                  <span className="sm:hidden">Account</span>
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
