import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { shouldApplyBoardReloadResponse } from "@/features/board/model/reload-policy";

describe("board reload policy", () => {
  it("keeps manual reload authoritative", () => {
    assert.equal(
      shouldApplyBoardReloadResponse({
        silent: false,
        requestVersion: 1,
        currentVersion: 2,
      }),
      true,
    );
  });

  it("drops stale silent polling responses after local mutations", () => {
    assert.equal(
      shouldApplyBoardReloadResponse({
        silent: true,
        requestVersion: 1,
        currentVersion: 2,
      }),
      false,
    );
  });

  it("applies silent polling responses when board state was unchanged", () => {
    assert.equal(
      shouldApplyBoardReloadResponse({
        silent: true,
        requestVersion: 2,
        currentVersion: 2,
      }),
      true,
    );
  });
});
