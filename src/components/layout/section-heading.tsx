import * as React from "react";
import { cn } from "@/shared/lib/utils";

type SectionHeadingProps = {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  align?: "start" | "center";
  size?: "sm" | "md" | "lg";
};

const TITLE_SIZE: Record<NonNullable<SectionHeadingProps["size"]>, string> = {
  sm: "text-xl sm:text-2xl",
  md: "text-2xl sm:text-3xl",
  lg: "text-3xl sm:text-4xl",
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
  align = "start",
  size = "md",
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        align === "center" && "items-center text-center",
        className,
      )}
    >
      {eyebrow ? (
        <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          {eyebrow}
        </span>
      ) : null}
      <h2
        className={cn(
          "font-semibold tracking-tight text-foreground",
          TITLE_SIZE[size],
        )}
      >
        {title}
      </h2>
      {description ? (
        <p className="max-w-2xl text-pretty text-base leading-7 text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
