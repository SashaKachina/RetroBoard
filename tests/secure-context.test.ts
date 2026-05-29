import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  INSECURE_CONTEXT_MESSAGE,
  isInsecureBrowserContext,
} from "../src/shared/lib/secure-context.ts";

describe("secure context helpers", () => {
  it("returns false on the server (no window)", () => {
    assert.equal(isInsecureBrowserContext(), false);
  });

  it("describes how to fix the insecure-context error", () => {
    assert.match(INSECURE_CONTEXT_MESSAGE, /localhost/);
    assert.match(INSECURE_CONTEXT_MESSAGE, /HTTPS/);
  });
});
