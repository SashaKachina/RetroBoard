import { expect, test } from "@playwright/test";
import * as allure from "allure-js-commons";
import {
  createBoardViaApi,
  createMusicTrackViaDb,
  getBoardViaApi,
  openBoard,
} from "./support/board-helpers";

test.describe("Музыкальное сопровождение", () => {
  test("фасилитатор включает тему, а участник видит плеер без stop", async ({
    page,
    request,
  }) => {
    await allure.epic("Релизная стабильность");
    await allure.feature("Музыкальное сопровождение");
    await allure.story("Выбор темы для ретро");
    await allure.suite("E2E: музыка");
    await allure.description(
      "Проверяем, что фасилитатор выбирает глобальную mp3-тему, а участник получает только unlock, volume и mute.",
    );

    const board = await createBoardViaApi(request, "Музыка QA Retro");
    const track = createMusicTrackViaDb(
      `Autotest retro beat ${test.info().project.name} ${Date.now()}`,
    );

    await allure.step("Фасилитатор включает музыкальную тему", async () => {
      await openBoard(page, board.board.id);
      await expect(page.getByTestId("music-title")).toHaveText(
        "Музыка не включена",
      );
      await page.getByTestId("music-track-select").click();
      await page.getByRole("option", { name: track.title }).click();
      await page.getByTestId("music-play").click();
      await expect(page.getByTestId("music-title")).toHaveText(track.title);
      await expect
        .poll(
          async () =>
            (await getBoardViaApi(request, board.board.id)).board.musicState,
        )
        .toMatchObject({
          status: "playing",
          trackId: track.id,
        });
    });

    await allure.step(
      "Участник видит плеер с названием, но без выключения музыки",
      async () => {
        await openBoard(page, board.board.id, "participant");

        await expect(page.getByTestId("music-title")).toHaveText(track.title);
        await expect(page.getByTestId("music-enable-sound")).toBeVisible();
        await expect(page.getByTestId("music-volume")).toBeVisible();
        await expect(page.getByTestId("music-mute")).toBeVisible();
        await expect(page.getByTestId("music-stop")).toHaveCount(0);
      },
    );
  });
});
