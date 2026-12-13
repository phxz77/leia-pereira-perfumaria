import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-linha bg-white/60 px-6 py-14 text-center", className)}>
      {icon && <div className="text-dourado">{icon}</div>}
      <h3 className="font-serif text-2xl text-bordo">{title}</h3>
      {description && <div className="max-w-md text-sm text-grafite-soft">{description}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-[#ece5da]", className)} />;
}
