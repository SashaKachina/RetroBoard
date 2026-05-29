import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

function collectLocalDevOrigins(): string[] {
  const origins = new Set<string>();
  const interfaces = networkInterfaces();

  for (const list of Object.values(interfaces)) {
    if (!list) continue;
    for (const entry of list) {
      if (entry.internal) continue;
      if (entry.family !== "IPv4") continue;
      origins.add(entry.address);
    }
  }

  return [...origins];
}

const envOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: [...collectLocalDevOrigins(), ...envOrigins],
};

export default nextConfig;
