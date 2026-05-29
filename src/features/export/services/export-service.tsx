"use client";

import { pdf } from "@react-pdf/renderer";
import { toPng } from "html-to-image";
import { RetroPdfDocument } from "@/features/export/components/pdf-report";
import { recordExportResult } from "@/features/board/actions/board-api";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";
import type {
  BoardAggregate,
  ExportFormat,
} from "@/features/board/model/types";
import { downloadBlob, downloadDataUrl } from "@/shared/lib/download";
import { normalizeError } from "@/shared/lib/errors";
import { slugifyFileName } from "@/shared/lib/utils";

export async function exportBoardAsPdf(aggregate: BoardAggregate) {
  return exportWithTracking(aggregate, "pdf", async () => {
    const blob = await pdf(<RetroPdfDocument aggregate={aggregate} />).toBlob();
    downloadBlob(blob, `${buildBaseFileName(aggregate)}.pdf`);
  });
}

export async function exportBoardAsPng(
  aggregate: BoardAggregate,
  reportElement: HTMLElement | null,
) {
  if (!reportElement) {
    throw new Error("Export report is not ready.");
  }

  return exportWithTracking(aggregate, "png", async () => {
    const dataUrl = await toPng(reportElement, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#f8fafc",
    });
    downloadDataUrl(dataUrl, `${buildBaseFileName(aggregate)}.png`);
  });
}

async function exportWithTracking(
  aggregate: BoardAggregate,
  format: ExportFormat,
  exportFn: () => Promise<void>,
) {
  const startedAt = performance.now();
  const cardsCount = aggregate.cards.length;

  safeCapture(AnalyticsEvent.RetroExportStarted, {
    board_id: aggregate.board.id,
    export_format: format,
    cards_count: cardsCount,
  });

  await recordExportResult({
    boardId: aggregate.board.id,
    format,
    status: "started",
  }).catch(() => undefined);

  try {
    await exportFn();
    const durationMs = Math.round(performance.now() - startedAt);

    safeCapture(AnalyticsEvent.RetroExportCompleted, {
      board_id: aggregate.board.id,
      export_format: format,
      cards_count: cardsCount,
      duration_ms: durationMs,
    });

    await recordExportResult({
      boardId: aggregate.board.id,
      format,
      status: "completed",
      durationMs,
    }).catch(() => undefined);
  } catch (error) {
    const normalized = normalizeError(error, "export");

    safeCapture(AnalyticsEvent.RetroExportFailed, {
      board_id: aggregate.board.id,
      export_format: format,
      error_type: normalized.errorType,
      error_message_safe: normalized.safeMessage,
    });

    await recordExportResult({
      boardId: aggregate.board.id,
      format,
      status: "failed",
      errorType: normalized.errorType,
    }).catch(() => undefined);

    throw error;
  }
}

function buildBaseFileName(aggregate: BoardAggregate) {
  const title = slugifyFileName(aggregate.board.title) || "qa-retro";
  return `${title}-${aggregate.board.date.slice(0, 10)}`;
}
