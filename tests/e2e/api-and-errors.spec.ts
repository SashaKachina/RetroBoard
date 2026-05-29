import {
  expect,
  test,
  type APIRequestContext,
  type APIResponse,
} from "@playwright/test";
import * as allure from "allure-js-commons";
import {
  createCardViaApi,
  createBoardViaApi,
  createFeedbackFormViaApi,
  createValidBoardKeyHash,
  encryptedCardPayload,
  encryptedFeedbackPayload,
  encryptedPayloadForTest,
  getBoardKeyHash,
  getBoardViaApi,
} from "./support/board-helpers";

test.describe("Ошибки и API-валидация", () => {
  test("несуществующая доска показывает безопасную ошибку", async ({
    page,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Ошибки");
    await allure.story("Безопасное отображение ошибок");
    await allure.suite("E2E: ошибки и API");
    await allure.description(
      "Проверяем, что пользователь видит понятное сообщение, если ссылка на доску некорректна.",
    );

    await allure.step("Открываем ссылку на несуществующую доску", async () => {
      await page.goto(
        `/board/board_missing_for_e2e?role=facilitator${createValidBoardKeyHash()}`,
      );
    });

    await allure.step("Проверяем безопасное сообщение об ошибке", async () => {
      await expect(page.getByText("Доска не открылась")).toBeVisible();
      await expect(page.getByText("Board was not found.")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Повторить" }),
      ).toBeVisible();
    });
  });

  test("API отклоняет невалидные данные доски, карточек, таймера, feedback и экспорта", async ({
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("API-валидация");
    await allure.story("Защита бизнес-контрактов");
    await allure.suite("E2E: ошибки и API");
    await allure.description(
      "Проверяем, что сервер не принимает пустые карточки, некорректный таймер и недопустимую оценку feedback.",
    );

    const board = await createBoardViaApi(request, "API validation QA Retro");

    await allure.step("Проверяем запрет невалидных данных доски", async () => {
      for (const data of [
        { title: "" },
        { title: "x".repeat(121) },
        { date: "2026-05-13" },
      ]) {
        const response = await request.post("/api/boards", { data });

        expect(response.status()).toBe(400);
        await expectValidationMessage(response);
      }
    });

    await allure.step("Проверяем запрет невалидных карточек", async () => {
      for (const data of [
        {
          data: {
            column: "good",
            text: "",
          },
        },
        {
          data: {
            column: "risk",
            text: "Некорректная колонка",
          },
        },
        {
          data: {
            column: "good",
            text: "x".repeat(2001),
          },
        },
        {
          data: {
            column: "good",
            text: "Valid text",
            authorName: "x".repeat(81),
          },
        },
        {
          data: {
            column: "good",
            text: {
              v: 1,
              alg: "AES-GCM-256",
              iv: "not base64",
              ciphertext: "abc",
            },
          },
        },
      ]) {
        const response = await request.post(
          `/api/boards/${board.board.id}/cards`,
          data,
        );

        expect(response.status()).toBe(400);
        await expectValidationMessage(response);
      }
    });

    await allure.step(
      "Проверяем запрет некорректной команды и длительности таймера",
      async () => {
        for (const data of [
          {
            data: {
              action: "start",
              durationSeconds: 1,
            },
          },
          {
            data: {
              action: "reset",
              durationSeconds: 7201,
            },
          },
          {
            data: {
              action: "skip",
            },
          },
        ]) {
          const response = await request.patch(
            `/api/boards/${board.board.id}/timer`,
            data,
          );

          expect(response.status()).toBe(400);
          await expectValidationMessage(response);
        }
      },
    );

    await allure.step(
      "Проверяем запрет недопустимой оценки feedback",
      async () => {
        const withForm = await createFeedbackFormViaApi(
          request,
          board.board.id,
        );
        for (const data of [
          {
            data: {
              formId: withForm.feedbackForm?.id,
              answers: {},
              rating: 6,
            },
          },
          {
            data: {
              formId: "",
              response: await encryptedFeedbackPayload(board.board.id, {
                answers: {},
              }),
            },
          },
          {
            data: {
              formId: withForm.feedbackForm?.id,
              response: {
                v: 1,
                alg: "AES-GCM-256",
                iv: "not base64",
                ciphertext: "abc",
              },
            },
          },
        ]) {
          const response = await request.post(
            `/api/boards/${board.board.id}/feedback/responses`,
            data,
          );

          expect(response.status()).toBe(400);
          await expectValidationMessage(response);
        }
      },
    );

    await allure.step("Проверяем запрет невалидного экспорта", async () => {
      for (const data of [
        {
          format: "csv",
          status: "completed",
        },
        {
          format: "png",
          status: "cancelled",
        },
        {
          format: "pdf",
          status: "completed",
          durationMs: -1,
        },
        {
          format: "pdf",
          status: "failed",
          errorType: "x".repeat(81),
        },
      ]) {
        const response = await request.post(
          `/api/boards/${board.board.id}/exports`,
          { data },
        );

        expect(response.status()).toBe(400);
        await expectValidationMessage(response);
      }
    });
  });

  test("API возвращает безопасные 400 и 404 для битого JSON и отсутствующих сущностей", async ({
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("API-валидация");
    await allure.story("Безопасные негативные контракты API");
    await allure.suite("E2E: ошибки и API");
    await allure.description(
      "Проверяем, что битый JSON не превращается в 500, а отсутствующие доски и карточки дают безопасный not-found.",
    );

    const board = await createBoardViaApi(request, "Negative API QA Retro");
    const missingBoardId = `board_missing_${Date.now()}`;

    await allure.step(
      "Битый JSON во всех body-parsing routes дает 400",
      async () => {
        for (const endpoint of [
          { method: "POST", url: "/api/boards" },
          { method: "PATCH", url: `/api/boards/${board.board.id}` },
          { method: "POST", url: `/api/boards/${board.board.id}/cards` },
          { method: "PATCH", url: `/api/boards/${board.board.id}/cards` },
          { method: "DELETE", url: `/api/boards/${board.board.id}/cards` },
          { method: "PATCH", url: `/api/boards/${board.board.id}/timer` },
          {
            method: "POST",
            url: `/api/boards/${board.board.id}/feedback/responses`,
          },
          { method: "POST", url: `/api/boards/${board.board.id}/exports` },
        ]) {
          const response = await malformedJsonRequest(
            request,
            endpoint.method,
            endpoint.url,
          );

          expect(response.status()).toBe(400);
          await expectValidationMessage(response);
        }
      },
    );

    await allure.step(
      "Отсутствующие доски, карточки и формы дают безопасные 404",
      async () => {
        const encryptedText = await encryptedPayloadForTest("Missing entity");
        const encryptedFeedback = await encryptedPayloadForTest(
          JSON.stringify({ answers: { useful: "Missing entity" } }),
        );
        const responses = [
          {
            response: await request.get(
              `/api/boards/${missingBoardId}?role=unknown`,
            ),
            message: "Board was not found.",
          },
          {
            response: await request.patch(`/api/boards/${missingBoardId}`, {
              data: {
                status: "completed",
              },
            }),
            message: "Board was not found.",
          },
          {
            response: await request.post(
              `/api/boards/${missingBoardId}/cards`,
              {
                data: {
                  column: "good",
                  text: encryptedText,
                },
              },
            ),
            message: "Board was not found.",
          },
          {
            response: await request.patch(
              `/api/boards/${board.board.id}/cards`,
              {
                data: {
                  cardId: "card_missing",
                  text: encryptedText,
                },
              },
            ),
            message: "Card was not found.",
          },
          {
            response: await request.delete(
              `/api/boards/${board.board.id}/cards`,
              {
                data: {
                  cardId: "card_missing",
                },
              },
            ),
            message: "Card was not found.",
          },
          {
            response: await request.patch(
              `/api/boards/${missingBoardId}/timer`,
              {
                data: {
                  action: "start",
                  durationSeconds: 60,
                },
              },
            ),
            message: "Board was not found.",
          },
          {
            response: await request.post(
              `/api/boards/${missingBoardId}/feedback-form`,
              {
                data: {},
              },
            ),
            message: "Board was not found.",
          },
          {
            response: await request.post(
              `/api/boards/${missingBoardId}/feedback/responses`,
              {
                data: {
                  formId: "form_missing",
                  response: encryptedFeedback,
                },
              },
            ),
            message: "Board was not found.",
          },
          {
            response: await request.post(
              `/api/boards/${missingBoardId}/exports`,
              {
                data: {
                  format: "pdf",
                  status: "completed",
                },
              },
            ),
            message: "Board was not found.",
          },
        ];

        for (const { response, message } of responses) {
          expect(response.status()).toBe(404);
          await expectErrorMessage(response, message);
        }
      },
    );
  });

  test("raw API responses keep board, card, author and feedback content encrypted", async ({
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Приватность");
    await allure.story("Raw API не раскрывает пользовательский контент");
    await allure.suite("E2E: ошибки и API");
    await allure.description(
      "Проверяем, что серверные ответы API не содержат plaintext title, card text, author или feedback answer.",
    );

    const plaintext = {
      title: "Plain API Title",
      card: "Plain API Card",
      author: "Plain API Author",
      feedback: "Plain API Feedback",
    };
    const board = await createBoardViaApi(request, plaintext.title);
    await createCardViaApi(request, board.board.id, {
      column: "good",
      text: plaintext.card,
      authorName: plaintext.author,
    });
    const withForm = await createFeedbackFormViaApi(request, board.board.id);

    const feedbackResponse = await request.post(
      `/api/boards/${board.board.id}/feedback/responses`,
      {
        data: {
          formId: withForm.feedbackForm?.id,
          response: await encryptedFeedbackPayload(board.board.id, {
            answers: {
              useful: plaintext.feedback,
            },
            rating: 5,
          }),
        },
      },
    );

    expect(feedbackResponse.status()).toBe(201);

    const rawPayload = JSON.stringify(
      await getBoardViaApi(request, board.board.id),
    );

    for (const value of Object.values(plaintext)) {
      expect(rawPayload).not.toContain(value);
    }
  });

  test("completed-доска отклоняет мутации контента через API и сохраняет состояние", async ({
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("API-валидация");
    await allure.story("Read-only контракт completed-доски");
    await allure.suite("E2E: ошибки и API");
    await allure.description(
      "Проверяем, что завершенную доску нельзя менять прямыми API-запросами, а чтение и экспортные записи остаются доступными.",
    );

    const board = await createBoardViaApi(request, "Read-only API QA Retro");
    const beforeCompletionCardText = "Карточка до завершения";
    const withCard = await createCardViaApi(request, board.board.id, {
      column: "good",
      text: beforeCompletionCardText,
    });
    const cardId = withCard.cards[0].id as string;
    const withForm = await createFeedbackFormViaApi(request, board.board.id);
    const formId = withForm.feedbackForm?.id;

    await allure.step("Завершаем доску через API", async () => {
      const completeResponse = await request.patch(
        `/api/boards/${board.board.id}`,
        {
          data: {
            status: "completed",
          },
        },
      );

      expect(completeResponse.ok()).toBeTruthy();
    });

    await allure.step(
      "Проверяем запрет всех контентных мутаций после завершения",
      async () => {
        const responses = [
          await request.post(`/api/boards/${board.board.id}/cards`, {
            data: await encryptedCardPayload(board.board.id, {
              column: "bad",
              text: "Новая карточка после завершения",
            }),
          }),
          await request.patch(`/api/boards/${board.board.id}/cards`, {
            data: {
              cardId,
              text: await encryptedFeedbackPayload(board.board.id, {
                answers: {
                  useful: "Редактирование после завершения",
                },
              }),
            },
          }),
          await request.patch(`/api/boards/${board.board.id}/cards`, {
            data: {
              cardId,
              toColumn: "improvement",
            },
          }),
          await request.delete(`/api/boards/${board.board.id}/cards`, {
            data: {
              cardId,
            },
          }),
          await request.patch(`/api/boards/${board.board.id}/timer`, {
            data: {
              action: "start",
              durationSeconds: 60,
            },
          }),
          await request.post(`/api/boards/${board.board.id}/feedback-form`, {
            data: {},
          }),
          await request.post(
            `/api/boards/${board.board.id}/feedback/responses`,
            {
              data: {
                formId,
                response: await encryptedFeedbackPayload(board.board.id, {
                  answers: {
                    useful: "Ответ после завершения",
                  },
                  rating: 5,
                }),
              },
            },
          ),
        ];

        for (const response of responses) {
          expect(response.status()).toBe(409);
          await expectErrorMessage(response, "Completed retro is read-only.");
        }
      },
    );

    await allure.step(
      "Проверяем, что чтение и запись результата экспорта разрешены",
      async () => {
        const exportResponse = await request.post(
          `/api/boards/${board.board.id}/exports`,
          {
            data: {
              format: "pdf",
              status: "completed",
              durationMs: 100,
            },
          },
        );
        expect(exportResponse.ok()).toBeTruthy();

        const aggregate = await getBoardViaApi(request, board.board.id);
        expect(aggregate.board.status).toBe("completed");
        expect(aggregate.board.exported).toBe(true);
        expect(aggregate.cards).toHaveLength(1);
        expect(aggregate.cards[0].text).not.toContain(beforeCompletionCardText);
        expect(aggregate.cards[0].column).toBe("good");
        expect(aggregate.feedbackSubmissionsCount).toBe(0);
      },
    );
  });

  test("participant cookie не дублирует одного участника и считает новый браузер отдельно", async ({
    browser,
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Участники");
    await allure.story("Participant cookie");
    await allure.suite("E2E: ошибки и API");
    await allure.description(
      "Проверяем, что повторное открытие ссылки тем же участником не завышает счетчик, а новый браузер считается отдельно.",
    );

    const board = await createBoardViaApi(request, "Participant cookie Retro");
    const participantUrl = `/board/${board.board.id}?role=participant${getBoardKeyHash(
      board.board.id,
    )}`;

    await allure.step(
      "Открываем ссылку участника в первом браузере",
      async () => {
        await page.goto(participantUrl);
        await expect(page.getByTestId("board-status")).toBeVisible();
        await expect(page.getByText("1 participants")).toBeVisible();
      },
    );

    await allure.step(
      "Обновляем страницу и проверяем, что участник не задублировался",
      async () => {
        await page.reload();
        await expect(page.getByTestId("board-status")).toBeVisible();
        await expect(page.getByText("1 participants")).toBeVisible();
      },
    );

    await allure.step("Открываем ссылку во втором браузере", async () => {
      const baseURL = new URL(page.url()).origin;
      const secondContext = await browser.newContext({ baseURL });
      const secondPage = await secondContext.newPage();

      try {
        await secondPage.goto(participantUrl);
        await expect(secondPage.getByTestId("board-status")).toBeVisible();
        await expect(secondPage.getByText("2 participants")).toBeVisible();
      } finally {
        await secondContext.close();
      }
    });
  });
});

async function expectValidationMessage(response: APIResponse) {
  await expectErrorMessage(response, "Please check the entered data.");
}

async function malformedJsonRequest(
  request: APIRequestContext,
  method: string,
  url: string,
) {
  return request.fetch(url, {
    method,
    data: "{",
    headers: {
      "Content-Type": "application/json",
    },
  });
}

async function expectErrorMessage(response: APIResponse, message: string) {
  const body = (await response.json()) as {
    error?: {
      message?: string;
    };
  };

  expect(body.error?.message).toBe(message);
}
