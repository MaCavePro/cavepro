import { auth } from "@cavepro/auth";
import { checkBotId } from "botid/server";
import { toNextJsHandler } from "better-auth/next-js";

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

/** No public sign-up on the backoffice: admins are promoted from the CLI. BotID guards sign-in (ADR-016). */
export async function POST(request: Request) {
  const { pathname } = new URL(request.url);
  if (pathname.startsWith("/api/auth/sign-up")) return Response.json({ message: "Introuvable" }, { status: 404 });
  if (pathname === "/api/auth/sign-in/email" && (await checkBotId()).isBot) {
    return Response.json({ message: "Accès refusé" }, { status: 403 });
  }
  return handler.POST(request);
}
