"use client";

import { Download, FileImage, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ExportFormat } from "@/features/board/model/types";
import { messages } from "@/shared/messages";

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
          {messages.export.button}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel>{messages.export.menuLabel}</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => void onExport("pdf")}>
          <FileText className="size-4" />
          {messages.export.pdfReport}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void onExport("png")}>
          <FileImage className="size-4" />
          {messages.export.pngReport}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
