import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type Variant = "gold" | "bordo" | "outline" | "outline-light" | "ghost" | "danger" | "light";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-sm font-sans font-medium uppercase tracking-[0.14em] transition-all duration-300 ease-[var(--ease-luxe)] disabled:pointer-events-none disabled:opacity-50 select-none";

const variants: Record<Variant, string> = {
  gold: "bg-dourado text-bordo hover:bg-[#d3ab68] shadow-[0_1px_0_rgba(0,0,0,0.08)]",
  bordo: "bg-bordo text-marfim hover:bg-vinho",
  outline: "border border-bordo/25 text-bordo hover:border-dourado hover:text-vinho bg-transparent",
  "outline-light": "border border-champagne/50 text-champagne hover:border-dourado hover:text-dourado bg-transparent",
  ghost: "text-grafite hover:bg-bordo/5",
  danger: "bg-[#8f1d1d] text-white hover:bg-[#a42424]",
  light: "bg-white text-bordo hover:bg-marfim border border-linha",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[0.65rem]",
  md: "h-11 px-5 text-[0.7rem]",
  lg: "h-13 px-8 text-xs",
};

export function buttonClasses(variant: Variant = "bordo", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({ variant = "bordo", size = "md", loading, icon, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button className={buttonClasses(variant, size, className)} disabled={disabled || loading} {...props}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

type LinkButtonProps = ComponentProps<typeof Link> & { variant?: Variant; size?: Size; icon?: ReactNode };

export function LinkButton({ variant = "bordo", size = "md", icon, className, children, ...props }: LinkButtonProps) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {icon}
      {children}
    </Link>
  );
}
