import { rmSync } from "node:fs";
import { delimiter, join } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const localBinDirectory = join(root, "node_modules", ".bin");
const localBinExtension = process.platform === "win32" ? ".cmd" : "";

for (const directory of [
  join(root, ".next", "types"),
  join(root, ".next", "dev", "types"),
]) {
  rmSync(directory, { recursive: true, force: true });
}

const commands = [
  { command: localBin("next"), args: ["typegen"] },
  { command: localBin("tsc"), args: ["--noEmit"] },
];

for (const command of commands) {
  const status = runCommand(command);

  if (status !== 0) {
    process.exit(status);
  }
}

process.exit(0);

function runCommand({ command, args }) {
  const result = spawnSync(command, args, {
    cwd: root,
    env: {
      ...process.env,
      PATH: [localBinDirectory, process.env.PATH]
        .filter(Boolean)
        .join(delimiter),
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
