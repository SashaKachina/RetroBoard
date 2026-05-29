import { statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import * as allure from "allure-js-commons";
import {
  addCard,
  column,
  createBoardViaApi,
  openBoard,
} from "./support/board-helpers";

test.describe("Завершение ретро", () => {
  test("завершенная доска становится read-only, но остается доступной для чтения и экспорта", async ({
    page,
    request,
  }, testInfo) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Завершение ретро");
    await allure.story("Read-only состояние после завершения");
    await allure.suite("E2E: завершение");
    await allure.description(
      "Проверяем, что после завершения ретро нельзя менять содержимое, но ссылку можно открыть, а отчет можно экспортировать.",
    );

    const board = await createBoardViaApi(request, "Завершение QA Retro");

    await allure.step(
      "Открываем доску и добавляем карточку перед завершением",
      async () => {
        await openBoard(page, board.board.id);
        await addCard(page, "good", "Автотест: итоговая карточка");
      },
    );

    await allure.step("Подтверждаем завершение ретро", async () => {
      await page.getByRole("button", { name: "Complete" }).click();
      await page.getByRole("button", { name: "Завершить" }).click();
      await expect(page.getByTestId("board-status")).toHaveText("Completed");
      await expect(
        page.getByRole("heading", { name: "Ретро завершено" }),
      ).toBeVisible();
    });

    await allure.step(
      "Проверяем, что карточки и таймер больше нельзя изменять",
      async () => {
        await expect(page.getByTestId("new-card-text-good")).toBeDisabled();
        await expect(page.getByTestId("add-card-good")).toBeDisabled();
        await expect(
          page.getByRole("button", { name: "Start" }),
        ).toBeDisabled();
        await expect(
          page.getByRole("button", { name: "Complete" }),
        ).toBeDisabled();
        await expect(
          page.getByRole("button", { name: /^Feedback$/ }),
        ).toBeDisabled();
      },
    );

    await allure.step(
      "Проверяем, что экспорт и копирование ссылки остаются доступными",
      async () => {
        await expect(page.getByRole("button", { name: "Link" })).toBeEnabled();
        await expect(
          page.getByRole("button", { name: "Export" }),
        ).toBeEnabled();
      },
    );

    await allure.step("Скачиваем отчет с завершенной доски", async () => {
      const downloadPromise = page.waitForEvent("download");

      await page.getByRole("button", { name: "Export" }).click();
      await page.getByRole("menuitem", { name: "PDF report" }).click();

      const download = await downloadPromise;
      const targetPath = testInfo.outputPath("completed-retro-report.pdf");
      await download.saveAs(targetPath);
      expect(statSync(targetPath).size).toBeGreaterThan(100);
    });

    await allure.step(
      "Открываем завершенную доску по ссылке участника",
      async () => {
        await openBoard(page, board.board.id, "participant");
        await expect(page.getByTestId("board-status")).toHaveText("Completed");
        await expect(
          column(page, "good").getByText("Автотест: итоговая карточка"),
        ).toBeVisible();
      },
    );
  });
});
