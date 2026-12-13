import { auth } from "@cavepro/auth";
import { checkBotId } from "botid/server";
import { toNextJsHandler } from "better-auth/next-js";
import { BOTID_PROTECTED_AUTH_PATHS } from "@/lib/botid";

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

/**
 * ADR-016: BotID guards sign-in, sign-up and password reset. Better Auth's own database-backed
 * rate limiter and the WAF rule on /api/auth/* (infra/firewall.tf) sit behind and in front of it.
 */
export async function POST(request: Request) {
  const { pathname } = new URL(request.url);
  if (BOTID_PROTECTED_AUTH_PATHS.includes(pathname)) {
    const verification = await checkBotId();
    if (verification.isBot) return Response.json({ message: "Accès refusé" }, { status: 403 });
  }
  return handler.POST(request);
}
