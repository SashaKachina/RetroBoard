import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  API_UNAVAILABLE_MESSAGE,
  isNetworkFetchFailure,
} from "../src/shared/lib/network-error.ts";

describe("network error helpers", () => {
  it("detects fetch network failures", () => {
    assert.equal(isNetworkFetchFailure(new TypeError("Failed to fetch")), true);
    assert.equal(
      isNetworkFetchFailure(new Error("NetworkError when attempting fetch")),
      true,
    );
    assert.equal(isNetworkFetchFailure(new Error("Load failed")), true);
  });

  it("ignores non-network errors", () => {
    assert.equal(isNetworkFetchFailure(new Error("Validation failed")), false);
    assert.equal(isNetworkFetchFailure("oops"), false);
  });

  it("exposes a safe unavailable message", () => {
    assert.match(API_UNAVAILABLE_MESSAGE, /pnpm run dev/);
    assert.match(API_UNAVAILABLE_MESSAGE, /localhost:3000/);
  });
});
