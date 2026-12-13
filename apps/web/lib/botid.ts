/** Auth endpoints that BotID classifies (ADR-016). Shared by the client init and the route check. */
export const BOTID_PROTECTED_AUTH_PATHS = [
  "/api/auth/sign-in/email",
  "/api/auth/sign-up/email",
  "/api/auth/request-password-reset",
  "/api/auth/reset-password",
];
