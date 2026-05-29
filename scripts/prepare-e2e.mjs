import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

for (const path of [
  join(root, "data", "e2e"),
  join(root, "allure-results"),
  join(root, "test-results"),
  join(root, ".next"),
]) {
  rmSync(path, { recursive: true, force: true });
}

mkdirSync(join(root, "data", "e2e"), { recursive: true });
