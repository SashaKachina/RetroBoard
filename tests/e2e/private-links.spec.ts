import { expect, test, type Page } from "@playwright/test";
import * as allure from "allure-js-commons";
import {
  createBoardViaApi,
  createCardViaApi,
  createValidBoardKeyHash,
  getBoardKeyHash,
  openBoard,
} from "./support/board-helpers";

test.describe("Приватные ссылки доски", () => {
  test("доска не открывается без ключа или с неверным ключом", async ({
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Приватные ссылки");
    await allure.story("E2EE ключ в URL-фрагменте");
    await allure.suite("E2E: приватные ссылки");
    await allure.description(
      "Проверяем, что зашифрованная доска не раскрывается без приватного #key и с чужим ключом.",
    );

    const board = await createBoardViaApi(request, "Private link QA Retro");

    await allure.step("Открываем доску без #key", async () => {
      await page.goto(`/board/${board.board.id}?role=facilitator`);

      await expect(page.getByText("Доска не открылась")).toBeVisible();
      await expect(
        page.getByText(
          "Ключ шифрования не найден. Откройте доску по приватной ссылке.",
        ),
      ).toBeVisible();
    });

    await allure.step(
      "Открываем доску с валидным, но чужим ключом",
      async () => {
        await page.goto(
          `/board/${board.board.id}?role=participant${createValidBoardKeyHash()}`,
        );

        await expect(page.getByText("Доска не открылась")).toBeVisible();
        await expect(
          page.getByText(
            "Зашифрованные данные доски невозможно расшифровать этой ссылкой.",
          ),
        ).toBeVisible();
      },
    );
  });

  test("скопированная ссылка участника содержит роль, ключ и открывает расшифрованную доску", async ({
    browser,
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Приватные ссылки");
    await allure.story("Шеринг participant link");
    await allure.suite("E2E: приватные ссылки");
    await allure.description(
      "Проверяем, что фасилитатор копирует полноценную participant-ссылку, а новый браузер видит расшифрованное содержимое.",
    );

    const board = await createBoardViaApi(request, "Shared QA Retro");
    const cardText = "Shared link decrypts this card";
    const authorName = "QA Owner";
    await createCardViaApi(request, board.board.id, {
      column: "good",
      text: cardText,
      authorName,
    });

    await allure.step(
      "Копируем participant link с доски фасилитатора",
      async () => {
        await openBoard(page, board.board.id);
        const origin = new URL(page.url()).origin;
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

        expect(copiedUrl.pathname).toBe(`/board/${board.board.id}`);
        expect(copiedUrl.searchParams.get("role")).toBe("participant");
        expect(copiedUrl.hash).toBe(getBoardKeyHash(board.board.id));

        const secondContext = await browser.newContext({ baseURL: origin });
        const secondPage = await secondContext.newPage();

        try {
          await secondPage.goto(copiedLink);
          await expect(
            secondPage.getByRole("heading", { name: "Shared QA Retro" }),
          ).toBeVisible();
          await expect(
            secondPage.getByTestId("retro-column-good").getByText(cardText),
          ).toBeVisible();
          await expect(
            secondPage.getByTestId("retro-column-good").getByText(authorName),
          ).toBeVisible();
        } finally {
          await secondContext.close();
        }
      },
    );
  });
});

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
