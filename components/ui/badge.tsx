import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type Tone = "gold" | "bordo" | "neutral" | "success" | "warning" | "danger" | "info";

const tones: Record<Tone, string> = {
  gold: "bg-dourado/15 text-[#7a5a22] ring-dourado/30",
  bordo: "bg-bordo text-champagne ring-bordo",
  neutral: "bg-[#f1ece4] text-grafite-soft ring-linha",
  success: "bg-[#e8f3ec] text-[#1f6b3a] ring-[#bfe0cb]",
  warning: "bg-[#fdf3e1] text-[#8a5a00] ring-[#f2d9a6]",
  danger: "bg-[#fbeaea] text-[#9b1c1c] ring-[#f1c4c4]",
  info: "bg-[#eef2fb] text-[#2b4a8b] ring-[#cdd8f2]",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.68rem] font-medium tracking-wide ring-1 ring-inset",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
