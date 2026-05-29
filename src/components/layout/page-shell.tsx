import * as React from "react";
import { cn } from "@/shared/lib/utils";

type PageShellProps = React.HTMLAttributes<HTMLDivElement> & {
  size?: "narrow" | "default" | "wide" | "board";
};

const SIZE_CLASSES: Record<NonNullable<PageShellProps["size"]>, string> = {
  narrow: "max-w-2xl",
  default: "max-w-5xl",
  wide: "max-w-7xl",
  board: "max-w-[1500px]",
};

export function PageShell({
  className,
  size = "default",
  ...props
}: PageShellProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-5 sm:px-6 lg:px-8",
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
