import { expect, test } from "@playwright/test";
import * as allure from "allure-js-commons";
import {
  createBoardViaApi,
  createFeedbackFormViaApi,
  getBoardKeyHash,
  getBoardViaApi,
  openBoard,
} from "./support/board-helpers";

test.describe("Форма обратной связи", () => {
  test("участник открывает анонимную форму и отправляет структурированный ответ", async ({
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Обратная связь");
    await allure.story("Анонимная feedback form");
    await allure.suite("E2E: feedback");
    await allure.description(
      "Проверяем, что форма создается из доски, содержит все вопросы и сохраняет отправленный ответ.",
    );

    const board = await createBoardViaApi(request, "Feedback QA Retro");

    await allure.step(
      "Открываем доску и переходим к форме обратной связи",
      async () => {
        await openBoard(page, board.board.id);
        await page.getByRole("button", { name: /^Feedback$/ }).click({
          force: true,
        });
        await expect(page).toHaveURL(
          new RegExp(`/board/${board.board.id}/feedback#key=`),
        );
      },
    );

    await allure.step(
      "Проверяем, что форма содержит все ожидаемые вопросы",
      async () => {
        await expect(page.getByText("Anonymous feedback")).toBeVisible();
        await expect(page.getByLabel("Что было полезно?")).toBeVisible();
        await expect(page.getByLabel("Что было неудобно?")).toBeVisible();
        await expect(
          page.getByLabel("Какие проблемы стоит обсудить?"),
        ).toBeVisible();
        await expect(
          page.getByLabel("Какие улучшения предлагаешь?"),
        ).toBeVisible();
        await expect(page.getByText("Оценка ретро")).toBeVisible();
      },
    );

    await allure.step(
      "Заполняем часть ответов и выбираем оценку ретро",
      async () => {
        await page
          .getByLabel("Что было полезно?")
          .fill("Полезный тестовый ответ");
        await page
          .getByLabel("Какие проблемы стоит обсудить?")
          .fill("Проблема из автотеста");
        await page.getByRole("radio", { name: "4" }).click();
      },
    );

    await allure.step("Отправляем анонимную форму обратной связи", async () => {
      await page.getByRole("button", { name: "Отправить" }).click();
      await expect(
        page.getByRole("heading", { name: "Ответ сохранен" }),
      ).toBeVisible();
    });

    await allure.step(
      "Проверяем, что количество отправленных feedback-ответов увеличилось",
      async () => {
        await expect
          .poll(
            async () =>
              (await getBoardViaApi(request, board.board.id))
                .feedbackSubmissionsCount,
          )
          .toBe(1);
      },
    );

    await allure.step(
      "Возвращаемся к доске после отправки и не теряем приватный ключ",
      async () => {
        await page.getByRole("link", { name: "Вернуться к доске" }).click();

        await expect(page).toHaveURL(
          new RegExp(`/board/${board.board.id}#key=`),
        );
        await expect(page.getByTestId("board-status")).toBeVisible();
        await expect(
          page.getByRole("heading", { name: "Feedback QA Retro" }),
        ).toBeVisible();
      },
    );
  });

  test("прямое открытие feedback-страницы создает форму для active-доски", async ({
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Обратная связь");
    await allure.story("Прямая ссылка на feedback form");
    await allure.suite("E2E: feedback");
    await allure.description(
      "Проверяем, что участник может открыть feedback-страницу напрямую, даже если фасилитатор еще не нажимал кнопку Feedback.",
    );

    const board = await createBoardViaApi(request, "Direct feedback QA Retro");

    await allure.step("Открываем feedback-страницу напрямую", async () => {
      await page.goto(
        `/board/${board.board.id}/feedback${getBoardKeyHash(board.board.id)}`,
      );
      await expect(page.getByText("Anonymous feedback")).toBeVisible();
      await expect(page.getByLabel("Что было полезно?")).toBeVisible();
    });

    await allure.step("Проверяем, что форма появилась у доски", async () => {
      await expect
        .poll(async () =>
          Boolean((await getBoardViaApi(request, board.board.id)).feedbackForm),
        )
        .toBe(true);
    });
  });

  test("completed-доска отклоняет отправку feedback-ответа", async ({
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Обратная связь");
    await allure.story("Read-only feedback после завершения");
    await allure.suite("E2E: feedback");
    await allure.description(
      "Проверяем, что прямой URL существующей формы остается читаемым, но новый ответ после завершения ретро не сохраняется.",
    );

    const board = await createBoardViaApi(
      request,
      "Completed feedback QA Retro",
    );
    await createFeedbackFormViaApi(request, board.board.id);
    const completeResponse = await request.patch(
      `/api/boards/${board.board.id}`,
      {
        data: {
          status: "completed",
        },
      },
    );
    expect(completeResponse.ok()).toBeTruthy();

    await allure.step(
      "Открываем существующую форму завершенного ретро",
      async () => {
        await page.goto(
          `/board/${board.board.id}/feedback${getBoardKeyHash(board.board.id)}`,
        );
        await expect(page.getByText("Anonymous feedback")).toBeVisible();
        await page
          .getByLabel("Что было полезно?")
          .fill("Ответ, который нельзя сохранить");
        await page.getByRole("radio", { name: "5" }).click();
      },
    );

    await allure.step(
      "Проверяем отказ при отправке и неизменный счетчик ответов",
      async () => {
        await page.getByRole("button", { name: "Отправить" }).click();

        await expect(
          page.getByText("Не удалось отправить ответ"),
        ).toBeVisible();
        await expect(
          page.getByText("Completed retro is read-only."),
        ).toBeVisible();
        await expect(page.getByLabel("Что было полезно?")).toHaveValue(
          "Ответ, который нельзя сохранить",
        );
        await expect(page.getByRole("radio", { name: "5" })).toBeChecked();
        await expect
          .poll(
            async () =>
              (await getBoardViaApi(request, board.board.id))
                .feedbackSubmissionsCount,
          )
          .toBe(0);
      },
    );
  });
});
