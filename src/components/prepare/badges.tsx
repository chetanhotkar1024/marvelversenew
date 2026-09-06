import { AlertTriangle, Check, CircleDot, Star } from "lucide-react";

import { IMPORTANCE_LABEL, type Confidence, type Importance } from "@/lib/prepare/engine";
import { cn } from "@/lib/utils";

const STYLES: Record<Importance, string> = {
  essential: "border-primary/60 bg-primary/15 text-primary",
  recommended: "border-gold/60 bg-gold/10 text-gold",
  optional: "border-border bg-secondary text-muted-foreground",
  unconfirmed: "border-dashed border-muted-foreground/60 bg-transparent text-muted-foreground",
};

const ICONS: Record<Importance, typeof Star> = {
  essential: Star,
  recommended: CircleDot,
  optional: Check,
  unconfirmed: AlertTriangle,
};

/** Importance is communicated with an icon + text, never colour alone. */
export function ImportanceBadge({
  importance,
  className,
}: {
  importance: Importance;
  className?: string;
}) {
  const Icon = ICONS[importance];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        STYLES[importance],
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {IMPORTANCE_LABEL[importance]}
    </span>
  );
}

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  if (confidence === "confirmed") return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-muted-foreground/60 px-2 py-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
      <AlertTriangle className="h-3 w-3" aria-hidden />
      Unconfirmed
    </span>
  );
}
