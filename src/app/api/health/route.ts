import { ok } from "@/shared/lib/api-response";

export const runtime = "nodejs";

export async function GET() {
  return ok({
    ok: true,
    service: "qa-retro-board",
  });
}
