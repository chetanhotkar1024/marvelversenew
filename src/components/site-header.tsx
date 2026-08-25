import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LogOut, Menu, Search, Shield, User as UserIcon, X } from "lucide-react";
import { useEffect, useState } from "react";

import { universes } from "@/data/catalog";
import { useAuth } from "@/lib/auth";
import { useLibrary } from "@/lib/library";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/browse/$universe", params: { universe: "all" }, label: "Browse" },
  { to: "/timeline", label: "Timeline" },
  { to: "/tracker", label: "Tracker" },
  { to: "/quiz", label: "Quiz" },
] as const;

export function SiteHeader() {
  const { user, profile, signOut } = useAuth();
  const { isGuest, entries } = useLibrary();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const tracked = Object.keys(entries).length;
  const name = profile?.display_name || profile?.username || user?.email?.split("@")[0];

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    void navigate({ to: "/search", search: { q } });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <Shield className="h-4 w-4" />
          </span>
          <span className="display-title text-xl">
            Marvel<span className="text-primary">Verse</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              params={("params" in item ? item.params : {}) as never}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{ className: "bg-secondary text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <form onSubmit={submitSearch} className="ml-auto hidden items-center md:flex">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, cast…"
              aria-label="Search"
              className="h-9 w-56 rounded-full border border-input bg-surface pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {user ? (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                to="/account"
                className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm transition-colors hover:border-primary"
              >
                <UserIcon className="h-4 w-4 text-primary" />
                <span className="max-w-28 truncate">{name}</span>
              </Link>
              <button
                onClick={() => void signOut()}
                aria-label="Sign out"
                className="grid h-9 w-9 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 md:block"
            >
              Sign in
            </Link>
          )}

          <button
            className="grid h-9 w-9 place-items-center rounded-md border border-border md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {isGuest && (
        <div className="border-t border-border/70 bg-surface/70">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-1.5 text-[11px] text-muted-foreground">
            <span className="font-semibold uppercase tracking-wide text-gold">Guest mode</span>
            <span>
              {tracked > 0 ? `${tracked} titles saved on this device only.` : "Progress saves to this device only."}
            </span>
            <Link to="/auth" className="font-semibold text-primary hover:underline">
              Sign in to sync everywhere →
            </Link>
          </div>
        </div>
      )}

      {open && (
        <div className="border-t border-border bg-background md:hidden">
          <div className="space-y-1 px-4 py-3">
            <form onSubmit={submitSearch} className="pb-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search titles, cast…"
                aria-label="Search"
                className="h-10 w-full rounded-md border border-input bg-surface px-3 text-sm outline-none focus:border-primary"
              />
            </form>
            {NAV.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                params={("params" in item ? item.params : {}) as never}
                className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
            <div className="grid grid-cols-3 gap-1 pt-2">
              {universes.map((u) => (
                <Link
                  key={u.key}
                  to="/browse/$universe"
                  params={{ universe: u.key }}
                  className="rounded-md border border-border px-2 py-1.5 text-center text-xs text-muted-foreground"
                >
                  {u.name}
                </Link>
              ))}
            </div>
            <div className={cn("pt-3")}>
              {user ? (
                <div className="flex gap-2">
                  <Link
                    to="/account"
                    className="flex-1 rounded-md border border-border px-3 py-2 text-center text-sm"
                  >
                    Account
                  </Link>
                  <button
                    onClick={() => void signOut()}
                    className="rounded-md border border-border px-3 py-2 text-sm text-muted-foreground"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <Link
                  to="/auth"
                  className="block rounded-md bg-primary px-3 py-2 text-center text-sm font-semibold text-primary-foreground"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
