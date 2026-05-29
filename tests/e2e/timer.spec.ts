import { expect, test } from "@playwright/test";
import * as allure from "allure-js-commons";
import {
  createBoardViaApi,
  getBoardViaApi,
  openBoard,
} from "./support/board-helpers";

test.describe("Таймер ретро", () => {
  test("таймер запускается, ставится на паузу, возобновляется и сбрасывается", async ({
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Таймер");
    await allure.story("Управление brainstorm-таймером");
    await allure.suite("E2E: таймер");
    await allure.description(
      "Проверяем ручное управление таймером фасилитатора во время ретро.",
    );

    const board = await createBoardViaApi(request, "Таймер QA Retro");

    await allure.step("Открываем доску с таймером по умолчанию", async () => {
      await openBoard(page, board.board.id);
      await expect(page.getByTestId("timer-display")).toHaveText("10:00");
    });

    await allure.step("Запускаем таймер", async () => {
      await page.getByRole("button", { name: "Старт" }).click();
      await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();
      await expect
        .poll(
          async () =>
            (await getBoardViaApi(request, board.board.id)).board.timerState
              .status,
        )
        .toBe("running");
    });

    await allure.step("Ставим таймер на паузу", async () => {
      await page.getByRole("button", { name: "Пауза" }).click();
      await expect(
        page.getByRole("button", { name: "Продолжить" }),
      ).toBeVisible();
      await expect
        .poll(
          async () =>
            (await getBoardViaApi(request, board.board.id)).board.timerState
              .status,
        )
        .toBe("paused");
    });

    await allure.step("Возобновляем таймер", async () => {
      await page.getByRole("button", { name: "Продолжить" }).click();
      await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();
      await expect
        .poll(
          async () =>
            (await getBoardViaApi(request, board.board.id)).board.timerState
              .status,
        )
        .toBe("running");
    });

    await allure.step("Сбрасываем таймер в исходное состояние", async () => {
      await page.getByRole("button", { name: "Сброс" }).click();
      await expect(page.getByRole("button", { name: "Старт" })).toBeVisible();
      await expect(page.getByTestId("timer-display")).toHaveText("10:00");
      await expect
        .poll(
          async () =>
            (await getBoardViaApi(request, board.board.id)).board.timerState
              .status,
        )
        .toBe("idle");
    });
  });

  test("завершенное состояние таймера отображается после серверного обновления", async ({
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Таймер");
    await allure.story("Завершенное состояние таймера");
    await allure.suite("E2E: таймер");
    await allure.description(
      "Проверяем быструю серверную фиксацию завершенного таймера без ожидания реальной минуты.",
    );

    const board = await createBoardViaApi(request, "Завершенный таймер");

    await allure.step(
      "Переводим таймер в завершенное состояние через API",
      async () => {
        const startResponse = await request.patch(
          `/api/boards/${board.board.id}/timer`,
          {
            data: {
              action: "start",
              durationSeconds: 60,
            },
          },
        );
        expect(startResponse.ok()).toBeTruthy();

        const completeResponse = await request.patch(
          `/api/boards/${board.board.id}/timer`,
          {
            data: {
              action: "complete",
            },
          },
        );
        expect(completeResponse.ok()).toBeTruthy();
      },
    );

    await allure.step(
      "Открываем доску и проверяем нулевой остаток времени",
      async () => {
        await openBoard(page, board.board.id);
        await expect(page.getByTestId("timer-display")).toHaveText("00:00");
        await expect
          .poll(
            async () =>
              (await getBoardViaApi(request, board.board.id)).board.timerState
                .status,
          )
          .toBe("completed");
      },
    );
  });

  test("фасилитатор меняет длительность таймера и сбрасывает к выбранному значению", async ({
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Таймер");
    await allure.story("Настройка длительности brainstorm-таймера");
    await allure.suite("E2E: таймер");
    await allure.description(
      "Проверяем, что выбранная через slider длительность используется при старте и reset.",
    );

    const board = await createBoardViaApi(request, "Custom timer QA Retro");

    await allure.step(
      "Открываем доску и увеличиваем таймер до 15 минут",
      async () => {
        await openBoard(page, board.board.id);
        const slider = page.getByRole("slider");

        await slider.focus();
        for (let index = 0; index < 5; index += 1) {
          await slider.press("ArrowRight");
        }

        await expect(page.getByText("15 минут")).toBeVisible();
      },
    );

    await allure.step(
      "Запускаем таймер с выбранной длительностью",
      async () => {
        await page.getByRole("button", { name: "Старт" }).click();
        await expect
          .poll(
            async () =>
              (await getBoardViaApi(request, board.board.id)).board.timerState,
          )
          .toMatchObject({
            durationSeconds: 900,
            status: "running",
          });
      },
    );

    await allure.step(
      "Reset возвращает таймер к тем же 15 минутам",
      async () => {
        await page.getByRole("button", { name: "Сброс" }).click();

        await expect(page.getByTestId("timer-display")).toHaveText("15:00");
        await expect
          .poll(
            async () =>
              (await getBoardViaApi(request, board.board.id)).board.timerState,
          )
          .toMatchObject({
            durationSeconds: 900,
            remainingSeconds: 900,
            status: "idle",
          });
      },
    );
  });
});
