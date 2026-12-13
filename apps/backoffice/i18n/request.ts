import { createRequestConfig } from "@cavepro/i18n/request";

/** The backoffice is French only (ADR-015). */
export default createRequestConfig(async () => ({ locale: "fr", timeZone: "Europe/Paris" }));
