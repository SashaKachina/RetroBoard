import { statSync } from "node:fs";
import { expect, test, type Download, type Page } from "@playwright/test";
import * as allure from "allure-js-commons";
import {
  addCard,
  createBoardViaApi,
  getBoardViaApi,
  openBoard,
} from "./support/board-helpers";

test.describe("Экспорт отчета", () => {
  test("фасилитатор скачивает PDF и PNG отчеты", async ({
    page,
    request,
  }, testInfo) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Экспорт");
    await allure.story("PDF и PNG отчет");
    await allure.suite("E2E: экспорт");
    await allure.description(
      "Проверяем, что отчеты скачиваются локально и доска фиксирует успешный экспорт.",
    );

    const board = await createBoardViaApi(request, "Экспорт QA Retro");

    await allure.step("Готовим доску с карточками для отчета", async () => {
      await openBoard(page, board.board.id);
      await addCard(page, "good", "Автотест: сильная сторона");
      await addCard(page, "bad", "Автотест: риск процесса");
      await addCard(page, "improvement", "Автотест: действие");
    });

    await allure.step("Скачиваем PDF-отчет и проверяем файл", async () => {
      const download = await downloadReport(page, "PDF report");
      await expectDownloadedFileToBeUseful(
        download,
        testInfo.outputPath("retro-report.pdf"),
      );
    });

    await allure.step("Скачиваем PNG-отчет и проверяем файл", async () => {
      const download = await downloadReport(page, "PNG report");
      await expectDownloadedFileToBeUseful(
        download,
        testInfo.outputPath("retro-report.png"),
      );
    });

    await allure.step(
      "Проверяем, что доска помечена как экспортированная",
      async () => {
        await expect
          .poll(
            async () =>
              (await getBoardViaApi(request, board.board.id)).board.exported,
          )
          .toBe(true);
      },
    );
  });
});

async function downloadReport(page: Page, menuItem: string) {
  const downloadPromise = page.waitForEvent("download");

  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("menuitem", { name: menuItem }).click();

  return downloadPromise;
}

async function expectDownloadedFileToBeUseful(
  download: Download,
  targetPath: string,
) {
  await download.saveAs(targetPath);
  expect(statSync(targetPath).size).toBeGreaterThan(100);
}
