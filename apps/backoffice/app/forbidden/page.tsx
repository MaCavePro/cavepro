import { getTranslations } from "next-intl/server";

export default async function ForbiddenPage() {
  const t = await getTranslations("backoffice.forbidden");
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <p>{t("body")}</p>
    </main>
  );
}
