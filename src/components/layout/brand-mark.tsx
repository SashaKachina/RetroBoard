import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { messages } from "@/shared/messages";

type BrandMarkProps = {
  className?: string;
  asLink?: boolean;
  size?: "sm" | "md";
};

export function BrandMark({
  className,
  asLink = true,
  size = "md",
}: BrandMarkProps) {
  const content = (
    <span
      className={cn(
        "inline-flex items-center gap-2.5",
        size === "sm" ? "text-sm" : "text-[15px]",
        className,
      )}
    >
      <span
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-soft ring-1 ring-inset ring-white/10",
          size === "sm" ? "size-8" : "size-9",
        )}
      >
        <Sparkles className={size === "sm" ? "size-4" : "size-[18px]"} />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="font-semibold tracking-tight text-foreground">
          {messages.brand.title}
        </span>
        <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          {messages.brand.subtitle}
        </span>
      </span>
    </span>
  );

  if (!asLink) return content;

  return (
    <Link
      href="/"
      className="inline-flex rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {content}
    </Link>
  );
}
