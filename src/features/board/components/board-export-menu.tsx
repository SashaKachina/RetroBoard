"use client";

import { Download, FileImage, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ExportFormat } from "@/features/board/model/types";

type BoardExportMenuProps = {
  isBusy?: boolean;
  onExport: (format: ExportFormat) => Promise<void>;
};

export function BoardExportMenu({ isBusy, onExport }: BoardExportMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={isBusy}>
          <Download className="size-4" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => void onExport("pdf")}>
          <FileText className="size-4" />
          PDF report
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void onExport("png")}>
          <FileImage className="size-4" />
          PNG report
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
