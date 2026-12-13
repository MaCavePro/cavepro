"use client";

import { ac, roles } from "@cavepro/platform/permissions";
import { adminClient, organizationClient, twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [organizationClient({ ac, roles }), twoFactorClient(), adminClient()],
});
