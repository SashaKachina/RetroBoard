import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { delimiter, join } from "node:path";

const mode = process.argv[2] === "release" ? "release" : "feature";
const e2eScript = mode === "release" ? "test:e2e:all" : "test:e2e";
const checks = [
  "format",
  "lint",
  "typecheck",
  "test:unit",
  "build",
  "deadcode",
  "audit",
  e2eScript,
];
const root = process.cwd();
const localBinDirectory = join(root, "node_modules", ".bin");
const localBinExtension = process.platform === "win32" ? ".cmd" : "";
const node = process.execPath;
const packageManagerExecPath = process.env.npm_execpath;
const unitTestFiles = readdirSync(join(root, "tests"))
  .filter((file) => file.endsWith(".test.ts"))
  .map((file) => join("tests", file));
let failureCode = 0;
let e2eStarted = false;

for (const script of checks) {
  if (script === e2eScript) {
    e2eStarted = true;
  }

  const scriptStatus = runScript(script);

  if (scriptStatus !== 0) {
    failureCode = scriptStatus;
    break;
  }
}

if (e2eStarted && failureCode === 0) {
  failureCode = runScript("test:report");
} else if (e2eStarted) {
  runScript("test:report");
}

process.exit(failureCode);

function runScript(script) {
  const commands = getScriptCommands(script);

  for (const command of commands) {
    const status = runCommand(command);

    if (status !== 0) {
      return status;
    }
  }

  return 0;
}

function getScriptCommands(script) {
  if (script === "format") {
    return [{ command: localBin("prettier"), args: ["--check", "."] }];
  }

  if (script === "lint") {
    return [{ command: localBin("eslint"), args: ["."] }];
  }

  if (script === "typecheck") {
    return [{ command: node, args: ["scripts/run-typecheck.mjs"] }];
  }

  if (script === "test:unit") {
    return [
      {
        command: node,
        args: [
          "--experimental-strip-types",
          "--loader",
          "./scripts/ts-alias-loader.mjs",
          "--test",
          ...unitTestFiles,
        ],
      },
    ];
  }

  if (script === "build") {
    return [
      {
        command: localBin("next"),
        args: ["build", "--webpack"],
        env: {
          NEXT_TEST_WASM: "1",
          NEXT_TEST_WASM_DIR: "node_modules/@next/swc-wasm-nodejs",
        },
      },
    ];
  }

  if (script === "deadcode") {
    return [{ command: localBin("knip"), args: ["--reporter", "compact"] }];
  }

  if (script === "audit") {
    return [getPackageManagerCommand(["audit"])];
  }

  if (script === "test:e2e" || script === "test:e2e:all") {
    return [
      { command: node, args: ["scripts/prepare-e2e.mjs"] },
      {
        command: localBin("playwright"),
        args: script === "test:e2e" ? ["test", "--project=chromium"] : ["test"],
      },
    ];
  }

  if (script === "test:report") {
    return [{ command: node, args: ["scripts/generate-allure-report.mjs"] }];
  }

  throw new Error(`Unknown verification script: ${script}`);
}

function runCommand({ command, args, env }) {
  const result = spawnSync(command, args, {
    cwd: root,
    env: {
      ...process.env,
      PATH: [localBinDirectory, process.env.PATH]
        .filter(Boolean)
        .join(delimiter),
      ...env,
    },
    stdio: "inherit",
  });

  if (result.error) {
    console.error(result.error.message);
    return 1;
  }

  return result.status ?? 1;
}

function localBin(name) {
  return join(root, "node_modules", ".bin", `${name}${localBinExtension}`);
}

function getPackageManagerCommand(args) {
  if (packageManagerExecPath?.includes("pnpm")) {
    return { command: node, args: [packageManagerExecPath, ...args] };
  }

  return { command: "pnpm", args };
}
