import { getProviderData } from "@flags-sdk/vercel";
import { createFlagsDiscoveryEndpoint } from "flags/next";
import * as flags from "@/flags";

/** Lets the Vercel Toolbar list and override flags on previews. */
export const GET = createFlagsDiscoveryEndpoint(() => getProviderData(flags));
