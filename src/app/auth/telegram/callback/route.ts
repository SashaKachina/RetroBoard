import { type NextRequest } from "next/server";
import { createTelegramCallbackResponse } from "@/features/admin/server/auth-flow";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return createTelegramCallbackResponse(request);
}
