import { statSync } from "node:fs";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import * as allure from "allure-js-commons";
import {
  addCard,
  column,
  createBoardViaApi,
  createCardAsParticipant,
  createParticipantRequestContext,
  deleteCardAsParticipant,
  disposeParticipantContexts,
  expectCreateCardRejected,
  getBoardKeyHash,
  getBoardViaApi,
  joinBoardAsParticipant,
  moveCardAsParticipant,
  openBoard,
  updateCardAsParticipant,
  type BoardColumn,
} from "./support/board-helpers";

const PARTICIPANT_API_COUNT = 14;
const BOARD_POLL_INTERVAL_MS = 7500;

test.describe("Мульти-участники ретро", () => {
  test("1 фасилитатор и 14 гостей проходят полный цикл ретро", async ({
    page,
    request,
    playwright,
  }, testInfo) => {
    test.setTimeout(180_000);

    await allure.epic("Релизная стабильность");
    await allure.feature("Мульти-участники");
    await allure.story("Гибридный сценарий на 15 человек");
    await allure.suite("E2E: мульти-участники");
    await allure.description(
      "Фасилитатор в браузере, 14 гостей через API с отдельными cookie. Проверяем конкурентные карточки, polling, таймер, экспорт и read-only после завершения.",
    );

    const boardTitle = `Multi QA Retro ${Date.now()}`;
    const board = await createBoardViaApi(request, boardTitle);
    const boardId = board.board.id;
    const facilitatorApi = page.request;

    await allure.step("Фасилитатор открывает доску и копирует ссылку", async () => {
      await openBoard(page, boardId);
      await installClipboardStub(page);
      await page.getByRole("button", { name: "Ссылка" }).click();

      const copiedLink = await page.evaluate(
        () =>
          (
            window as Window & {
              __qaRetroCopiedLink?: string;
            }
          ).__qaRetroCopiedLink,
      );

      if (!copiedLink) {
        throw new Error("Participant link was not copied.");
      }

      const copiedUrl = new URL(copiedLink);
      expect(copiedUrl.searchParams.get("role")).toBe("participant");
      expect(copiedUrl.hash).toBe(getBoardKeyHash(boardId));
    });

    const baseURL = new URL(page.url()).origin;
    const participantContexts = await Promise.all(
      Array.from({ length: PARTICIPANT_API_COUNT }, () =>
        createParticipantRequestContext(playwright, baseURL),
      ),
    );

    try {
      await allure.step(
        "14 гостей присоединяются по API с отдельными cookie",
        async () => {
          await Promise.all(
            participantContexts.map((context) =>
              joinBoardAsParticipant(context, boardId),
            ),
          );

          await expect(page.getByText("15 участников")).toBeVisible();
        },
      );

      await allure.step(
        "Все 15 участников параллельно создают карточки",
        async () => {
          await addCard(page, "good", "Фасилитатор: хорошо");
          await addCard(page, "bad", "Фасилитатор: плохо");

          await Promise.all(
            participantContexts.map(async (context, index) => {
              await createCardAsParticipant(context, boardId, {
                column: columnForIndex(index, 0),
                text: `Гость ${index + 1}: карточка A`,
                authorName: `QA ${index + 1}`,
              });
              await createCardAsParticipant(context, boardId, {
                column: columnForIndex(index, 1),
                text: `Гость ${index + 1}: карточка B`,
              });
            }),
          );
        },
      );

      await allure.step(
        "Polling доставляет все карточки фасилитатору",
        async () => {
          await expect
            .poll(
              async () =>
                (await getBoardViaApi(facilitatorApi, boardId, "facilitator"))
                  .cards.length,
              { timeout: 20_000 },
            )
            .toBe(30);

          await page.waitForTimeout(BOARD_POLL_INTERVAL_MS);
          await expect(page.getByText("30 карточек")).toBeVisible();
          await expect(
            column(page, "good").getByText("Фасилитатор: хорошо"),
          ).toBeVisible();
        },
      );

      await allure.step(
        "Гости параллельно редактируют и перемещают свои карточки",
        async () => {
          await Promise.all(
            participantContexts.map(async (context, index) => {
              const cardId = await readCardIdFromBoard(
                page,
                `Гость ${index + 1}: карточка A`,
              );

              await updateCardAsParticipant(context, boardId, {
                cardId,
                text: `Гость ${index + 1}: обновлено`,
              });
              await moveCardAsParticipant(context, boardId, {
                cardId,
                toColumn: "improvement",
              });
            }),
          );

          await page.waitForTimeout(BOARD_POLL_INTERVAL_MS);
          await expect(
            column(page, "improvement").getByText("Гость 1: обновлено"),
          ).toBeVisible();
        },
      );

      await allure.step("Фасилитатор управляет таймером", async () => {
        await page.getByRole("button", { name: "Старт" }).click();
        await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();
        await expect
          .poll(
            async () =>
              (await getBoardViaApi(facilitatorApi, boardId, "facilitator"))
                .board.timerState.status,
          )
          .toBe("running");

        await page.getByRole("button", { name: "Пауза" }).click();
        await expect(
          page.getByRole("button", { name: "Продолжить" }),
        ).toBeVisible();
        await expect
          .poll(
            async () =>
              (await getBoardViaApi(facilitatorApi, boardId, "facilitator"))
                .board.timerState.status,
          )
          .toBe("paused");

        await page.getByRole("button", { name: "Продолжить" }).click();
        await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();
      });

      await allure.step(
        "Два гостя удаляют карточки, фасилитатор видит обновление",
        async () => {
          const firstDeleteId = await readCardIdFromBoard(
            page,
            "Гость 1: карточка B",
          );
          const secondDeleteId = await readCardIdFromBoard(
            page,
            "Гость 2: карточка B",
          );

          await deleteCardAsParticipant(
            participantContexts[0],
            boardId,
            firstDeleteId,
          );
          await deleteCardAsParticipant(
            participantContexts[1],
            boardId,
            secondDeleteId,
          );

          await page.waitForTimeout(BOARD_POLL_INTERVAL_MS);
          await expect(page.getByText("28 карточек")).toBeVisible();
        },
      );

      await allure.step("Фасилитатор экспортирует PDF и PNG", async () => {
        const pdfDownload = await downloadReport(page, "PDF-отчёт");
        await expectDownloadedFile(
          pdfDownload,
          testInfo.outputPath("multi-retro-report.pdf"),
        );

        const pngDownload = await downloadReport(page, "PNG-отчёт");
        await expectDownloadedFile(
          pngDownload,
          testInfo.outputPath("multi-retro-report.png"),
        );

        await expect
          .poll(
            async () =>
              (await getBoardViaApi(facilitatorApi, boardId, "facilitator"))
                .board.exported,
          )
          .toBe(true);
      });

      await allure.step("Фасилитатор завершает ретро", async () => {
        await page.getByRole("button", { name: "Завершить" }).first().click();
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Завершить" })
          .click();
        await expect(page.getByTestId("board-status")).toHaveText("Завершено");
      });

      await allure.step(
        "Все гости получают read-only при попытке добавить карточку",
        async () => {
          await Promise.all(
            participantContexts.map((context) =>
              expectCreateCardRejected(context, boardId),
            ),
          );
          await expectCreateCardRejected(facilitatorApi, boardId);
        },
      );

      await allure.step("Финальное состояние доски согласовано", async () => {
        const aggregate = await getBoardViaApi(
          facilitatorApi,
          boardId,
          "facilitator",
        );

        expect(aggregate.board.status).toBe("completed");
        expect(aggregate.board.exported).toBe(true);
        expect(aggregate.participantsCount).toBe(15);
        expect(aggregate.cards).toHaveLength(28);
      });
    } finally {
      await disposeParticipantContexts(participantContexts);
    }
  });
});

function columnForIndex(participantIndex: number, cardIndex: number): BoardColumn {
  const columns: BoardColumn[] = ["good", "bad", "improvement"];
  return columns[(participantIndex + cardIndex) % columns.length];
}

async function readCardIdFromBoard(page: Page, cardText: string) {
  const card = page.locator('[data-testid^="retro-card-"]').filter({
    hasText: cardText,
  });
  await expect(card).toBeVisible();
  const testId = await card.getAttribute("data-testid");

  if (!testId?.startsWith("retro-card-")) {
    throw new Error(`Card id was not found for "${cardText}".`);
  }

  return testId.replace("retro-card-", "");
}

async function downloadReport(page: Page, menuItem: string) {
  const downloadPromise = page.waitForEvent("download");

  await page.getByRole("button", { name: "Экспорт" }).click();
  await page.getByRole("menuitem", { name: menuItem }).click();

  return downloadPromise;
}

async function expectDownloadedFile(
  download: Awaited<ReturnType<typeof downloadReport>>,
  targetPath: string,
) {
  await download.saveAs(targetPath);
  expect(statSync(targetPath).size).toBeGreaterThan(100);
}

async function installClipboardStub(page: Page) {
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          (
            window as Window & {
              __qaRetroCopiedLink?: string;
            }
          ).__qaRetroCopiedLink = value;
        },
      },
    });
  });
}
