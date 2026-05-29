import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const resultsDir = join(root, "allure-results");
const reportDir = join(root, "allure-report");
const localBinExtension = process.platform === "win32" ? ".cmd" : "";
const allureBin = join(
  root,
  "node_modules",
  ".bin",
  `allure${localBinExtension}`,
);

if (
  !existsSync(resultsDir) ||
  readdirSync(resultsDir).filter((file) => file.endsWith(".json")).length === 0
) {
  console.error(
    "Allure results were not found. Run test:e2e before generating the report.",
  );
  process.exit(1);
}

rmSync(reportDir, { recursive: true, force: true });
mkdirSync(reportDir, { recursive: true });

const result = spawnSync(allureBin, ["generate", "allure-results"], {
  cwd: root,
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error.message);
}

process.exit(result.status ?? 1);
