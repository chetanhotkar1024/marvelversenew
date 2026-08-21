import { Link } from "@tanstack/react-router";

import { universes } from "@/data/catalog";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-surface/50">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="display-title text-xl">
            Marvel<span className="text-primary">Verse</span>
          </p>
          <p className="mt-2 max-w-xs text-sm text-muted-foreground">
            An unofficial fan tracker for every Marvel movie and series across six universes.
          </p>
        </div>

        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gold">Universes</p>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            {universes.map((u) => (
              <li key={u.key}>
                <Link
                  to="/browse/$universe"
                  params={{ universe: u.key }}
                  className="transition-colors hover:text-foreground"
                >
                  {u.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gold">Explore</p>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li>
              <Link to="/timeline" className="transition-colors hover:text-foreground">
                Story timeline
              </Link>
            </li>
            <li>
              <Link to="/tracker" className="transition-colors hover:text-foreground">
                Watch tracker
              </Link>
            </li>
            <li>
              <Link to="/quiz" className="transition-colors hover:text-foreground">
                Trivia quiz
              </Link>
            </li>
            <li>
              <Link to="/account" className="transition-colors hover:text-foreground">
                Account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gold">About</p>
          <p className="text-sm text-muted-foreground">
            Fan-made project. Not affiliated with Marvel Studios or The Walt Disney Company. Artwork
            and metadata courtesy of TMDB.
          </p>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} MarvelVerse
      </div>
    </footer>
  );
}
