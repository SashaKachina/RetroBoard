import * as React from "react";
import { cn } from "@/shared/lib/utils";
import { PageShell } from "@/components/layout/page-shell";

type AppHeaderProps = {
  children?: React.ReactNode;
  actions?: React.ReactNode;
  size?: React.ComponentProps<typeof PageShell>["size"];
  sticky?: boolean;
  className?: string;
  contentClassName?: string;
};

export function AppHeader({
  children,
  actions,
  size = "wide",
  sticky = false,
  className,
  contentClassName,
}: AppHeaderProps) {
  return (
    <header
      className={cn(
        "z-30 border-b border-border/40 glass",
        sticky && "sticky top-0",
        className,
      )}
    >
      <PageShell size={size}>
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 py-3.5",
            contentClassName,
          )}
        >
          <div className="min-w-0 flex-1">{children}</div>
          {actions ? (
            <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
              {actions}
            </div>
          ) : null}
        </div>
      </PageShell>
    </header>
  );
}
