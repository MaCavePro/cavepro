import { getSession } from "@cavepro/auth";
import { createRequestConfig } from "@cavepro/i18n/request";

/** Locale and time zone come from the session (profile → restaurant → fr), never the URL. */
export default createRequestConfig(getSession);
