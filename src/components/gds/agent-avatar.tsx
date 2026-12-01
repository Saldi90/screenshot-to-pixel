import { cn } from "@/lib/utils";

export function AgentAvatar({ name, active = true, size = "md" }: { name: string; active?: boolean; size?: "sm" | "md" | "lg" }) {
  const initials = name.slice(0, 2).toUpperCase();
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center rounded-xl font-bold",
        active ? "bg-brand-gradient text-primary-foreground" : "bg-muted text-muted-foreground",
        size === "sm" && "size-7 text-[10px]",
        size === "md" && "size-9 text-xs",
        size === "lg" && "size-14 text-base",
      )}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}
