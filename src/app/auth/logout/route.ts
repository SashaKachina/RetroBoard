import { type NextRequest } from "next/server";
import { createAdminLogoutResponse } from "@/features/admin/server/auth-flow";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  return createAdminLogoutResponse(request);
}
