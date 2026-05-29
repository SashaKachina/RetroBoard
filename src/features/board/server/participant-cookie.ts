import { cookies } from "next/headers";
import { type NextResponse } from "next/server";
import { generateId } from "@/shared/lib/utils";

const PARTICIPANT_COOKIE = "qa_retro_participant_id";
const PARTICIPANT_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export async function getOrCreateParticipantId() {
  const cookieStore = await cookies();
  return (
    cookieStore.get(PARTICIPANT_COOKIE)?.value ?? generateId("participant")
  );
}

export function attachParticipantCookie(
  response: NextResponse,
  participantId: string,
) {
  response.cookies.set(PARTICIPANT_COOKIE, participantId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: PARTICIPANT_COOKIE_MAX_AGE_SECONDS,
  });
}
