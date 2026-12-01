import { cn } from "@/lib/utils";
import { statusTone, type StatusTone } from "@/lib/gds/constants";

const toneClass: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  info: "bg-info/15 text-info border-info/30",
  success: "bg-success/15 text-success border-success/30",
  warning: "bg-warning/15 text-warning border-warning/30",
  danger: "bg-destructive/15 text-destructive border-destructive/30",
  primary: "bg-primary/15 text-primary border-primary/30",
};

export function StatusBadge({ status, label, className }: { status: string; label?: string | undefined; className?: string | undefined }) {
  const tone = statusTone(status);
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-wide", toneClass[tone], className)}>
      <span className={cn("size-1.5 rounded-full bg-current", tone === "primary" && "animate-pulse")} />
      {label ?? status}
    </span>
  );
}
