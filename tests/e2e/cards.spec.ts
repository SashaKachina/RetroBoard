import { expect, test, type Page } from "@playwright/test";
import * as allure from "allure-js-commons";
import {
  addCard,
  column,
  createBoardViaApi,
  openBoard,
} from "./support/board-helpers";

test.describe("Карточки ретро", () => {
  test("карточки создаются, редактируются, перемещаются, удаляются и сохраняются после перезагрузки", async ({
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Карточки ретро");
    await allure.story("Полный жизненный цикл карточек");
    await allure.suite("E2E: карточки");
    await allure.description(
      "Проверяем основные операции с карточками во всех QA-колонках и сохранение результата в хранилище.",
    );

    const board = await createBoardViaApi(request, "Карточки QA Retro");
    const goodCard = "Автотест: хорошая практика";
    const badCard = "Автотест: проблема процесса";
    const improvementCard = "Автотест: действие для улучшения";
    const editedCard = "Автотест: обновленная хорошая практика";

    await allure.step("Открываем созданную доску фасилитатора", async () => {
      await openBoard(page, board.board.id);
    });

    await allure.step("Добавляем карточки во все три QA-колонки", async () => {
      await addCard(page, "good", goodCard, "QA");
      await addCard(page, "bad", badCard);
      await addCard(page, "improvement", improvementCard, "Lead QA");
      await expect(page.getByText("3 карточки")).toBeVisible();
    });

    await allure.step(
      "Проверяем, что пустую карточку нельзя добавить",
      async () => {
        await column(page, "good").getByTestId("add-card-good").click();
        await expect(page.getByText("Добавьте текст карточки")).toBeVisible();
      },
    );

    await allure.step("Редактируем текст и автора карточки", async () => {
      await openCardActions(page, goodCard);
      await page.getByRole("menuitem", { name: "Редактировать" }).click();
      await page.getByTestId("edit-card-text").fill(editedCard);
      await page.getByTestId("edit-card-author").fill("Senior QA");
      await page.getByRole("button", { name: "Сохранить" }).click();

      await expect(column(page, "good").getByText(editedCard)).toBeVisible();
      await expect(column(page, "good").getByText("Senior QA")).toBeVisible();
    });

    await allure.step(
      "Проверяем, что пустое редактирование не закрывает диалог",
      async () => {
        await openCardActions(page, editedCard);
        await page.getByRole("menuitem", { name: "Редактировать" }).click();
        await page.getByTestId("edit-card-text").fill("   ");
        await page.getByRole("button", { name: "Сохранить" }).click();

        await expect(
          page.getByText("Карточка не может быть пустой"),
        ).toBeVisible();
        await expect(
          page.getByRole("heading", { name: "Редактировать карточку" }),
        ).toBeVisible();

        await page.getByRole("button", { name: "Отмена" }).click();
      },
    );

    await allure.step(
      "Очищаем автора карточки и проверяем, что он пропал",
      async () => {
        await openCardActions(page, editedCard);
        await page.getByRole("menuitem", { name: "Редактировать" }).click();
        await page.getByTestId("edit-card-text").fill(editedCard);
        await page.getByTestId("edit-card-author").fill("");
        await page.getByRole("button", { name: "Сохранить" }).click();

        await expect(column(page, "good").getByText(editedCard)).toBeVisible();
        await expect(
          column(page, "good").getByText("Senior QA"),
        ).not.toBeVisible();
      },
    );

    await allure.step(
      "Отменяем удаление и проверяем, что карточка осталась на доске",
      async () => {
        await openCardActions(page, badCard);
        await page.getByRole("menuitem", { name: "Удалить" }).click();
        await page.getByRole("button", { name: "Отмена" }).click();
        await expect(column(page, "bad").getByText(badCard)).toBeVisible();
      },
    );

    await allure.step("Удаляем карточку после подтверждения", async () => {
      await openCardActions(page, badCard);
      await page.getByRole("menuitem", { name: "Удалить" }).click();
      await page.getByRole("button", { name: "Удалить" }).last().click();

      await expect(column(page, "bad").getByText(badCard)).not.toBeVisible();
      await expect(page.getByText("2 карточки")).toBeVisible();
    });

    await allure.step("Перемещаем карточку в другую колонку", async () => {
      await openCardActions(page, improvementCard);
      await page.getByRole("menuitem", { name: "Переместить" }).hover();
      await page.getByRole("menuitem", { name: "Плохо" }).click();

      await expect(
        column(page, "improvement").getByText(improvementCard),
      ).not.toBeVisible();
      await expect(
        column(page, "bad").getByText(improvementCard),
      ).toBeVisible();
    });

    await allure.step(
      "Проверяем, что изменения сохранились после обновления страницы",
      async () => {
        await page.reload();

        await expect(column(page, "good").getByText(editedCard)).toBeVisible();
        await expect(
          column(page, "good").getByText("Senior QA"),
        ).not.toBeVisible();
        await expect(
          column(page, "bad").getByText(improvementCard),
        ).toBeVisible();
        await expect(column(page, "bad").getByText(badCard)).not.toBeVisible();
      },
    );
  });
});

async function openCardActions(page: Page, cardText: string) {
  const card = page.locator('[data-testid^="retro-card-"]').filter({
    hasText: cardText,
  });

  await card.getByRole("button", { name: "Действия карточки" }).click();
}
