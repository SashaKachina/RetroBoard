import { expect, test } from "@playwright/test";
import * as allure from "allure-js-commons";
import { column } from "./support/board-helpers";

test.describe("Создание ретро-доски", () => {
  test("фасилитатор создает доску с главной страницы", async ({ page }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Создание доски");
    await allure.story("Фасилитатор начинает QA Retro");
    await allure.suite("E2E: основной путь ретро");
    await allure.description(
      "Проверяем, что фасилитатор может создать ретро-доску, попасть на уникальную ссылку и увидеть стартовое состояние продукта.",
    );

    await allure.step("Открываем главную страницу приложения", async () => {
      await page.goto("/");
      await expect(
        page.getByRole("heading", {
          name: "Простая доска для редкого, но полезного QA-ретро",
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Настройки админа" }),
      ).toBeVisible();
    });

    await allure.step(
      "Создаем новую ретро-доску с пользовательским названием",
      async () => {
        await page.getByLabel("Название ретро").fill("Релизное QA Retro");
        await page.getByRole("button", { name: "Создать ретро" }).click();
      },
    );

    await allure.step(
      "Проверяем, что открылась ссылка фасилитатора",
      async () => {
        await expect(page).toHaveURL(/\/board\/board_[^/]+\?role=facilitator/);
        await expect(
          page.getByRole("heading", { name: "Релизное QA Retro" }),
        ).toBeVisible();
      },
    );

    await allure.step(
      "Проверяем стартовое состояние доски и таймера",
      async () => {
        await expect(page.getByTestId("board-status")).toHaveText("Активно");
        await expect(page.getByText("0 карточек")).toBeVisible();
        await expect(
          column(page, "good").getByText("Что было хорошо"),
        ).toBeVisible();
        await expect(
          column(page, "bad").getByText("Что было плохо"),
        ).toBeVisible();
        await expect(
          column(page, "improvement").getByText(
            "Что будем делать, чтобы улучшить ситуацию",
          ),
        ).toBeVisible();
        await expect(page.getByTestId("timer-display")).toHaveText("10:00");
      },
    );
  });
});
