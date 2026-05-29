import { type NextRequest } from "next/server";
import { createTelegramStartResponse } from "@/features/admin/server/auth-flow";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return createTelegramStartResponse(request);
}
