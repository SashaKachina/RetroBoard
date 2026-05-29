import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";

const root = process.cwd();
const srcRoot = join(root, "src");

describe("architecture guards", () => {
  it("keeps PostHog capture behind analytics internals", () => {
    const violations = readSourceFiles()
      .filter(({ content }) => /posthog\.capture/.test(content))
      .map(({ file }) => file);

    assert.deepEqual(violations, []);
  });

  it("keeps storage and SQLite access inside storage or API routes", () => {
    const forbiddenStoragePatterns = [
      /@\/features\/storage/,
      /node:sqlite/,
      /DatabaseSync/,
      /getDatabase\(/,
    ];
    const violations = readSourceFiles()
      .filter(
        ({ file }) =>
          !file.startsWith("src/features/storage/") &&
          !file.startsWith("src/app/api/"),
      )
      .filter(({ content }) =>
        forbiddenStoragePatterns.some((pattern) => pattern.test(content)),
      )
      .map(({ file }) => file);

    assert.deepEqual(violations, []);
  });

  it("keeps direct fetch calls behind the shared API client", () => {
    const violations = readSourceFiles()
      .filter(({ file }) => file !== "src/shared/lib/api.ts")
      .filter(({ content }) => /\bfetch\s*\(/.test(content))
      .map(({ file }) => file);

    assert.deepEqual(violations, []);
  });

  it("keeps browser storage out of application source", () => {
    const violations = readSourceFiles()
      .filter(({ content }) =>
        /\b(?:localStorage|sessionStorage)\b/.test(content),
      )
      .map(({ file }) => file);

    assert.deepEqual(violations, []);
  });

  it("keeps safeCapture payload keys privacy-safe", () => {
    const violations = readSourceFiles().flatMap(({ file, content }) =>
      findUnsafeSafeCaptureKeys(content).map((key) => `${file}: ${key}`),
    );

    assert.deepEqual(violations, []);
  });

  it("keeps direct analytics capture out of UI components", () => {
    const violations = readSourceFiles()
      .filter(({ file }) => file.includes("/components/"))
      .filter(({ content }) => /\bsafeCapture\s*\(/.test(content))
      .map(({ file }) => file);

    assert.deepEqual(violations, []);
  });

  it("keeps shared helpers and shared components free of feature imports", () => {
    const violations = readSourceFiles()
      .filter(
        ({ file }) =>
          file.startsWith("src/shared/") || file.startsWith("src/components/"),
      )
      .filter(({ content }) => content.includes("@/features/"))
      .map(({ file }) => file);

    assert.deepEqual(violations, []);
  });
});

function readSourceFiles() {
  return walk(srcRoot)
    .filter((file) => file.endsWith(".ts") || file.endsWith(".tsx"))
    .map((absolutePath) => ({
      file: toProjectPath(absolutePath),
      content: readFileSync(absolutePath, "utf8"),
    }));
}

function walk(directory: string): string[] {
  if (!existsSync(directory)) {
    return [];
  }

  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);

    if (statSync(path).isDirectory()) {
      return walk(path);
    }

    return [path];
  });
}

function toProjectPath(path: string) {
  return relative(root, path).split(sep).join("/");
}

const SAFE_ANALYTICS_PAYLOAD_KEYS = new Set([
  "actual_duration_seconds",
  "area",
  "answers_count",
  "average_text_length",
  "bad_cards_count",
  "board_id",
  "cards_count",
  "cards_count_after_create",
  "cards_total",
  "column",
  "created_from",
  "duration_minutes",
  "duration_ms",
  "duration_seconds",
  "elapsed_seconds",
  "error_message_safe",
  "error_type",
  "export_format",
  "exported",
  "feedback_submissions_count",
  "form_id",
  "from_column",
  "good_cards_count",
  "has_feedback_form",
  "has_rating",
  "improvement_cards_count",
  "new_text_length",
  "old_text_length",
  "operation",
  "participants_count",
  "planned_duration_seconds",
  "previous_remaining_seconds",
  "remaining_seconds",
  "role",
  "route",
  "template_type",
  "text_length",
  "to_column",
]);

const SENSITIVE_ANALYTICS_KEY_PARTS = new Set([
  "answer",
  "author",
  "content",
  "email",
  "message",
  "name",
  "text",
]);

function findUnsafeSafeCaptureKeys(content: string) {
  return [...content.matchAll(/safeCapture\([\s\S]*?\n\s*\);/g)].flatMap(
    ([captureCall]) =>
      [...captureCall.matchAll(/\b([A-Za-z_][A-Za-z0-9_]*)\s*:/g)]
        .map(([, key]) => key)
        .filter((key): key is string => Boolean(key))
        .filter(
          (key) =>
            !SAFE_ANALYTICS_PAYLOAD_KEYS.has(key) &&
            splitAnalyticsKey(key).some((part) =>
              SENSITIVE_ANALYTICS_KEY_PARTS.has(part),
            ),
        ),
  );
}

function splitAnalyticsKey(key: string) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}
